import argparse
import os
import random
import shutil
from pathlib import Path

import kagglehub
from ultralytics import YOLO


BASE_DIR = Path(__file__).resolve().parent
DATASET_HANDLE = "ulnnproject/food-freshness-dataset"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def download_dataset() -> Path:
    path = kagglehub.dataset_download(DATASET_HANDLE)
    return Path(path)


def has_images(path: Path) -> bool:
    return any(child.is_file() and child.suffix.lower() in IMAGE_EXTENSIONS for child in path.iterdir())


def image_count(path: Path) -> int:
    return sum(1 for child in path.iterdir() if child.is_file() and child.suffix.lower() in IMAGE_EXTENSIONS)


def find_classification_root(dataset_path: Path) -> Path:
    candidates = []
    for root, dirs, _files in os.walk(dataset_path):
        root_path = Path(root)
        image_child_dirs = [root_path / directory for directory in dirs if has_images(root_path / directory)]
        if len(image_child_dirs) >= 2:
            count = sum(image_count(directory) for directory in image_child_dirs)
            candidates.append((count, root_path))

    if not candidates:
        raise RuntimeError(f"Could not find class folders inside {dataset_path}")

    candidates.sort(reverse=True, key=lambda item: item[0])
    return candidates[0][1]


def link_or_copy(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists():
        return
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def prepare_split(source_root: Path, output_root: Path, val_ratio: float, max_per_class: int | None) -> Path:
    if output_root.exists():
        shutil.rmtree(output_root)

    class_dirs = [path for path in source_root.iterdir() if path.is_dir() and has_images(path)]
    if len(class_dirs) < 2:
        raise RuntimeError(f"Expected at least two class folders in {source_root}")

    for class_dir in class_dirs:
        images = [path for path in class_dir.iterdir() if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS]
        random.shuffle(images)
        if max_per_class:
            images = images[:max_per_class]

        val_count = max(1, int(len(images) * val_ratio))
        val_images = set(images[:val_count])

        for image in images:
            split = "val" if image in val_images else "train"
            destination = output_root / split / class_dir.name / image.name
            link_or_copy(image, destination)

    return output_root


def install_best_weight(run_dir: Path) -> Path:
    best_weight = run_dir / "weights" / "best.pt"
    if not best_weight.exists():
        raise RuntimeError(f"Training finished, but best weight was not found at {best_weight}")

    active_model = BASE_DIR / "best.pt"
    backup_model = BASE_DIR / "best.previous.pt"
    if active_model.exists() and not backup_model.exists():
        shutil.copy2(active_model, backup_model)

    shutil.copy2(best_weight, active_model)
    return active_model


def main() -> None:
    parser = argparse.ArgumentParser(description="Train FarmChainX freshness classifier from KaggleHub dataset.")
    parser.add_argument("--dataset", type=Path, default=None, help="Existing dataset path. Downloads with KaggleHub if omitted.")
    parser.add_argument("--epochs", type=int, default=20)
    parser.add_argument("--imgsz", type=int, default=224)
    parser.add_argument("--batch", type=int, default=16)
    parser.add_argument("--val-ratio", type=float, default=0.2)
    parser.add_argument("--max-per-class", type=int, default=None, help="Optional cap for faster test training.")
    args = parser.parse_args()

    dataset_path = args.dataset or download_dataset()
    source_root = find_classification_root(dataset_path)
    prepared_root = prepare_split(
        source_root=source_root,
        output_root=BASE_DIR / "datasets" / "food_freshness_cls",
        val_ratio=args.val_ratio,
        max_per_class=args.max_per_class,
    )

    model = YOLO("yolo11n-cls.pt")
    results = model.train(
        data=str(prepared_root),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        project=str(BASE_DIR / "runs"),
        name="food_freshness_cls",
        exist_ok=True,
    )

    installed_path = install_best_weight(Path(results.save_dir))
    print(f"Dataset source: {source_root}")
    print(f"Prepared dataset: {prepared_root}")
    print(f"Installed model: {installed_path}")


if __name__ == "__main__":
    main()

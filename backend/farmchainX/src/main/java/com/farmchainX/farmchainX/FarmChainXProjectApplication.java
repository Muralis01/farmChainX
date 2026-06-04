package com.farmchainX.farmchainX;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FarmChainXProjectApplication {

	public static void main(String[] args) {
		SpringApplication.run(FarmChainXProjectApplication.class, args);
	}


}

package com.garage.gvsts;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class GvstApplication {

    public static void main(String[] args) {
        SpringApplication.run(GvstApplication.class, args);
    }

}

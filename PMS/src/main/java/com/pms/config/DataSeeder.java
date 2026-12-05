package com.pms.config;

import com.pms.entity.Product;
import com.pms.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

/** Inserts sample products on the very first start so the dashboard is not empty. */
@Configuration
public class DataSeeder {

    @Bean
    @ConditionalOnProperty(name = "app.seed-data", havingValue = "true")
    CommandLineRunner seed(ProductRepository repository) {
        return args -> {
            if (repository.count() > 0) {
                return;
            }
            repository.saveAll(List.of(
                    new Product("Wireless Headphones", "Electronics", new BigDecimal("2499.00"), 45),
                    new Product("Smartphone X1", "Electronics", new BigDecimal("18999.00"), 12),
                    new Product("Laptop Pro 14", "Electronics", new BigDecimal("54999.00"), 7),
                    new Product("Smart Watch", "Electronics", new BigDecimal("6999.00"), 0),
                    new Product("USB-C Cable", "Accessories", new BigDecimal("399.00"), 150),
                    new Product("Power Bank 20000mAh", "Accessories", new BigDecimal("1499.00"), 8),
                    new Product("Ergonomic Office Chair", "Furniture", new BigDecimal("7499.00"), 15),
                    new Product("Standing Desk", "Furniture", new BigDecimal("15999.00"), 4),
                    new Product("Notebook Pack (5)", "Stationery", new BigDecimal("249.00"), 220),
                    new Product("Gel Pens (10)", "Stationery", new BigDecimal("120.00"), 300),
                    new Product("Steel Water Bottle", "Home", new BigDecimal("599.00"), 60),
                    new Product("LED Desk Lamp", "Home", new BigDecimal("899.00"), 9)
            ));
        };
    }
}

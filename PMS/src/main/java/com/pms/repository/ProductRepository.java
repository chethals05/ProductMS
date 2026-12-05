package com.pms.repository;

import com.pms.entity.Product;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {

    List<Product> findByPriceGreaterThanEqual(BigDecimal minPrice);

    List<Product> findByCategoryIgnoreCase(String category);

    /** Highest stock first. Pass PageRequest.of(0, limit) to get the top N. */
    @Query("select p from Product p order by p.quantity desc, p.productId asc")
    List<Product> findTopNByOrderByQuantityDesc(Pageable pageable);
}

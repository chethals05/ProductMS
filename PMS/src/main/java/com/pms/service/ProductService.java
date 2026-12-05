package com.pms.service;

import com.pms.dto.ProductDTO;
import com.pms.dto.ProductSummaryDTO;

import java.math.BigDecimal;
import java.util.List;

public interface ProductService {

    ProductDTO create(ProductDTO dto);

    List<ProductDTO> getAll();

    ProductDTO getById(Integer productId);

    ProductDTO update(Integer productId, ProductDTO dto);

    void delete(Integer productId);

    List<ProductDTO> findByMinPrice(BigDecimal minPrice);

    List<ProductDTO> findByCategory(String category);

    List<ProductDTO> topStock(int limit);

    ProductSummaryDTO summary();
}

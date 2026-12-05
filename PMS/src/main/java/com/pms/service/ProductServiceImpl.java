package com.pms.service;

import com.pms.dto.CategoryStat;
import com.pms.dto.ProductDTO;
import com.pms.dto.ProductSummaryDTO;
import com.pms.entity.Product;
import com.pms.exception.BadRequestException;
import com.pms.exception.ResourceNotFoundException;
import com.pms.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
@Transactional
public class ProductServiceImpl implements ProductService {

    private static final BigDecimal ZERO = BigDecimal.ZERO;

    private final ProductRepository repository;
    private final int lowStockThreshold;

    public ProductServiceImpl(ProductRepository repository,
                              @Value("${app.low-stock-threshold:10}") int lowStockThreshold) {
        this.repository = repository;
        this.lowStockThreshold = lowStockThreshold;
    }

    // ---------------- CRUD ----------------

    @Override
    public ProductDTO create(ProductDTO dto) {
        validate(dto);
        Product product = new Product();
        copy(dto, product);
        return toDto(repository.save(product));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> getAll() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "productId"))
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDTO getById(Integer productId) {
        return toDto(find(productId));
    }

    @Override
    public ProductDTO update(Integer productId, ProductDTO dto) {
        validate(dto);
        Product product = find(productId);
        copy(dto, product);
        return toDto(repository.save(product));
    }

    @Override
    public void delete(Integer productId) {
        repository.delete(find(productId));
    }

    // ---------------- Reports ----------------

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> findByMinPrice(BigDecimal minPrice) {
        if (minPrice == null || minPrice.compareTo(ZERO) < 0) {
            throw new BadRequestException("minPrice must be 0 or greater");
        }
        return repository.findByPriceGreaterThanEqual(minPrice).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> findByCategory(String category) {
        if (category == null || category.isBlank()) {
            throw new BadRequestException("category must not be blank");
        }
        return repository.findByCategoryIgnoreCase(category.trim()).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDTO> topStock(int limit) {
        if (limit < 1 || limit > 100) {
            throw new BadRequestException("limit must be between 1 and 100");
        }
        return repository.findTopNByOrderByQuantityDesc(PageRequest.of(0, limit))
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ProductSummaryDTO summary() {
        List<Product> all = repository.findAll();

        long units = 0, low = 0, out = 0;
        BigDecimal value = ZERO;
        Map<String, long[]> counts = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        Map<String, BigDecimal> values = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);

        for (Product p : all) {
            int qty = p.getQuantity();
            BigDecimal line = p.getPrice().multiply(BigDecimal.valueOf(qty));
            units += qty;
            value = value.add(line);
            if (qty == 0) out++;
            else if (qty < lowStockThreshold) low++;

            long[] c = counts.computeIfAbsent(p.getCategory(), k -> new long[2]);
            c[0]++;
            c[1] += qty;
            values.merge(p.getCategory(), line, BigDecimal::add);
        }

        List<CategoryStat> categories = new ArrayList<>();
        counts.forEach((name, c) -> categories.add(new CategoryStat(name, c[0], c[1], values.get(name))));

        long total = all.size();
        return new ProductSummaryDTO(total, units, value, total - low - out, low, out, lowStockThreshold, categories);
    }

    // ---------------- Helpers ----------------

    private Product find(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product with ID " + id + " was not found"));
    }

    /** Business rules: Price > 0.00 and Quantity >= 0 (plus non-blank text). */
    private void validate(ProductDTO dto) {
        if (dto.getProductName() == null || dto.getProductName().isBlank()) {
            throw new BadRequestException("Product name is required");
        }
        if (dto.getCategory() == null || dto.getCategory().isBlank()) {
            throw new BadRequestException("Category is required");
        }
        if (dto.getPrice() == null || dto.getPrice().compareTo(ZERO) <= 0) {
            throw new BadRequestException("Price must be greater than 0.00");
        }
        if (dto.getQuantity() == null || dto.getQuantity() < 0) {
            throw new BadRequestException("Quantity cannot be negative");
        }
    }

    private void copy(ProductDTO dto, Product product) {
        product.setProductName(dto.getProductName().trim());
        product.setCategory(dto.getCategory().trim());
        product.setPrice(dto.getPrice());
        product.setQuantity(dto.getQuantity());
    }

    private ProductDTO toDto(Product p) {
        ProductDTO dto = new ProductDTO();
        dto.setProductId(p.getProductId());
        dto.setProductName(p.getProductName());
        dto.setCategory(p.getCategory());
        dto.setPrice(p.getPrice());
        dto.setQuantity(p.getQuantity());

        int qty = p.getQuantity();
        if (qty == 0) {
            dto.setStockStatus("OUT_OF_STOCK");
        } else if (qty < lowStockThreshold) {
            dto.setStockStatus("LOW_STOCK");
        } else {
            dto.setStockStatus("IN_STOCK");
        }
        dto.setLowStock(qty < lowStockThreshold);
        return dto;
    }
}

package com.pms.controller;

import com.pms.dto.ProductDTO;
import com.pms.dto.ProductSummaryDTO;
import com.pms.service.ProductService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
@Validated
public class ProductController {

    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    // ---------- CRUD ----------

    /** ProductAdd - 201 Created */
    @PostMapping
    public ResponseEntity<ProductDTO> add(@Valid @RequestBody ProductDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    /** ProductDisplay - 200 */
    @GetMapping
    public List<ProductDTO> display() {
        return service.getAll();
    }

    /** ProductGetById - 200 / 404 */
    @GetMapping("/{productId}")
    public ProductDTO getById(@PathVariable Integer productId) {
        return service.getById(productId);
    }

    /** ProductUpdate - 200 / 404 */
    @PutMapping("/{productId}")
    public ProductDTO update(@PathVariable Integer productId, @Valid @RequestBody ProductDTO dto) {
        return service.update(productId, dto);
    }

    /** ProductDelete - 204 / 404 */
    @DeleteMapping("/{productId}")
    public ResponseEntity<Void> delete(@PathVariable Integer productId) {
        service.delete(productId);
        return ResponseEntity.noContent().build();
    }

    // ---------- Reports ----------

    /** Rep: Price - products with price >= minPrice */
    @GetMapping("/reports/price")
    public List<ProductDTO> byPrice(@RequestParam @DecimalMin(value = "0.00", message = "must be 0 or greater") BigDecimal minPrice) {
        return service.findByMinPrice(minPrice);
    }

    /** Rep: Category - case-insensitive category match */
    @GetMapping("/reports/category")
    public List<ProductDTO> byCategory(@RequestParam @NotBlank(message = "must not be blank") String category) {
        return service.findByCategory(category);
    }

    /** Rep: TopStock - N products with the highest quantity */
    @GetMapping("/reports/top-stock")
    public List<ProductDTO> topStock(@RequestParam(defaultValue = "5")
                                     @Min(value = 1, message = "must be at least 1")
                                     @Max(value = 100, message = "must be at most 100") int limit) {
        return service.topStock(limit);
    }

    /** Extra: aggregate numbers for the dashboard and Reports page */
    @GetMapping("/reports/summary")
    public ProductSummaryDTO summary() {
        return service.summary();
    }
}

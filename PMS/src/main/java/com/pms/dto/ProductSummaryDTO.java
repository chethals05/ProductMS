package com.pms.dto;

import java.math.BigDecimal;
import java.util.List;

/** Aggregate numbers that power the dashboard cards, charts and the Reports page. */
public record ProductSummaryDTO(
        long totalProducts,
        long totalUnits,
        BigDecimal inventoryValue,
        long inStockCount,
        long lowStockCount,
        long outOfStockCount,
        int lowStockThreshold,
        List<CategoryStat> categories) {
}

package com.pms.dto;

import java.math.BigDecimal;

public record CategoryStat(String category, long products, long units, BigDecimal value) {
}

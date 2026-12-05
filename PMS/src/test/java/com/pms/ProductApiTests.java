package com.pms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class ProductApiTests {

    @Autowired
    private MockMvc mvc;

    private static final String VALID =
            "{\"productName\":\"Test Mouse\",\"category\":\"Accessories\",\"price\":499.00,\"quantity\":25}";

    @Test
    void createReturns201() throws Exception {
        mvc.perform(post("/api/v1/products").contentType(MediaType.APPLICATION_JSON).content(VALID))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.productId").exists())
                .andExpect(jsonPath("$.stockStatus").value("IN_STOCK"));
    }

    @Test
    void zeroPriceReturns400() throws Exception {
        String bad = "{\"productName\":\"Bad\",\"category\":\"X\",\"price\":0,\"quantity\":1}";
        mvc.perform(post("/api/v1/products").contentType(MediaType.APPLICATION_JSON).content(bad))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.price").exists());
    }

    @Test
    void negativeQuantityReturns400() throws Exception {
        String bad = "{\"productName\":\"Bad\",\"category\":\"X\",\"price\":10,\"quantity\":-1}";
        mvc.perform(post("/api/v1/products").contentType(MediaType.APPLICATION_JSON).content(bad))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unknownIdReturns404() throws Exception {
        mvc.perform(get("/api/v1/products/999999")).andExpect(status().isNotFound());
    }

    @Test
    void listAndReportsReturn200() throws Exception {
        mvc.perform(get("/api/v1/products")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/products/reports/price").param("minPrice", "1000")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/products/reports/category").param("category", "electronics")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/products/reports/top-stock").param("limit", "3")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/products/reports/summary")).andExpect(status().isOk());
    }

    @Test
    void invalidTopStockLimitReturns400() throws Exception {
        mvc.perform(get("/api/v1/products/reports/top-stock").param("limit", "0")).andExpect(status().isBadRequest());
    }

    @Test
    void deleteReturns204() throws Exception {
        String res = mvc.perform(post("/api/v1/products").contentType(MediaType.APPLICATION_JSON).content(VALID))
                .andReturn().getResponse().getContentAsString();
        String id = res.replaceAll(".*\"productId\":(\\d+).*", "$1");
        mvc.perform(delete("/api/v1/products/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/products/" + id)).andExpect(status().isNotFound());
    }
}

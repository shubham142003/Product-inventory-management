package com.example.inventory.service;

import com.example.inventory.entity.Product;
import com.example.inventory.exception.ResourceNotFoundException;
import com.example.inventory.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<Product> getProducts(String search, String category) {
        String normalizedSearch = normalizeBlankToNull(search);
        String normalizedCategory = normalizeBlankToNull(category);
        return productRepository.searchProducts(normalizedSearch, normalizedCategory);
    }

    @Transactional(readOnly = true)
    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));
    }

    @Transactional
    public Product createProduct(Product product) {
        sanitize(product);
        if (productRepository.existsBySkuIgnoreCase(product.getSku())) {
            throw new IllegalArgumentException("A product with SKU '" + product.getSku() + "' already exists.");
        }
        product.setId(null);
        return productRepository.save(product);
    }

    @Transactional
    public Product updateProduct(Long id, Product updated) {
        Product existing = getProductById(id);
        sanitize(updated);

        if (productRepository.existsBySkuIgnoreCaseAndIdNot(updated.getSku(), id)) {
            throw new IllegalArgumentException("Another product with SKU '" + updated.getSku() + "' already exists.");
        }

        existing.setName(updated.getName());
        existing.setSku(updated.getSku());
        existing.setCategory(updated.getCategory());
        existing.setQuantity(updated.getQuantity());
        existing.setPrice(updated.getPrice());
        existing.setDescription(updated.getDescription());

        return productRepository.save(existing);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product existing = getProductById(id);
        productRepository.delete(existing);
    }

    @Transactional(readOnly = true)
    public List<Product> getLowStockProducts(int threshold) {
        return productRepository.findByQuantityLessThanEqualOrderByQuantityAsc(threshold);
    }

    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return productRepository.findDistinctCategories();
    }

    private void sanitize(Product product) {
        if (product.getName() != null) {
            product.setName(product.getName().trim());
        }
        if (product.getSku() != null) {
            product.setSku(product.getSku().trim().toUpperCase());
        }
        if (product.getCategory() != null) {
            product.setCategory(product.getCategory().trim());
        }
        if (product.getDescription() != null) {
            String trimmed = product.getDescription().trim();
            product.setDescription(trimmed.isEmpty() ? null : trimmed);
        }
    }

    private String normalizeBlankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

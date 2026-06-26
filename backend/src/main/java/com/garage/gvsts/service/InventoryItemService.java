package com.garage.gvsts.service;

import com.garage.gvsts.entity.InventoryItem;
import com.garage.gvsts.repository.InventoryItemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class InventoryItemService {

    @Autowired
    private InventoryItemRepository inventoryItemRepository;

    public List<InventoryItem> getAllItems() {
        return inventoryItemRepository.findAll();
    }

    public Optional<InventoryItem> getItemById(Integer itemId) {
        return inventoryItemRepository.findById(itemId);
    }

    public Optional<InventoryItem> getItemBySku(String sku) {
        return inventoryItemRepository.findBySku(sku);
    }

    public List<InventoryItem> getItemsByCategory(String category) {
        return inventoryItemRepository.findByCategory(category);
    }

    public List<InventoryItem> getItemsByStatus(String status) {
        return inventoryItemRepository.findByStatus(status);
    }

    public InventoryItem createItem(InventoryItem item) {
        item.setCreatedAt(LocalDateTime.now());
        item.setUpdatedAt(LocalDateTime.now());
        return inventoryItemRepository.save(item);
    }

    public InventoryItem updateItem(Integer itemId, InventoryItem itemDetails) {
        Optional<InventoryItem> existingItem = inventoryItemRepository.findById(itemId);
        if (existingItem.isPresent()) {
            InventoryItem item = existingItem.get();
            
            if (itemDetails.getName() != null) {
                item.setName(itemDetails.getName());
            }
            if (itemDetails.getCategory() != null) {
                item.setCategory(itemDetails.getCategory());
            }
            if (itemDetails.getQuantity() != null) {
                item.setQuantity(itemDetails.getQuantity());
            }
            if (itemDetails.getReorderLevel() != null) {
                item.setReorderLevel(itemDetails.getReorderLevel());
            }
            if (itemDetails.getUnitPrice() != null) {
                item.setUnitPrice(itemDetails.getUnitPrice());
            }
            if (itemDetails.getStatus() != null) {
                item.setStatus(itemDetails.getStatus());
            }
            if (itemDetails.getDescription() != null) {
                item.setDescription(itemDetails.getDescription());
            }
            if (itemDetails.getSupplierId() != null) {
                item.setSupplierId(itemDetails.getSupplierId());
            }
            if (itemDetails.getLocation() != null) {
                item.setLocation(itemDetails.getLocation());
            }
            
            item.setUpdatedAt(LocalDateTime.now());
            return inventoryItemRepository.save(item);
        }
        return null;
    }

    public void deleteItem(Integer itemId) {
        inventoryItemRepository.deleteById(itemId);
    }

    public InventoryItem updateStock(Integer itemId, Integer quantity) {
        Optional<InventoryItem> existingItem = inventoryItemRepository.findById(itemId);
        if (existingItem.isPresent()) {
            InventoryItem item = existingItem.get();
            item.setQuantity(quantity);
            item.setLastRestocked(LocalDateTime.now());
            item.setUpdatedAt(LocalDateTime.now());
            return inventoryItemRepository.save(item);
        }
        return null;
    }

    public List<InventoryItem> getLowStockItems() {
        List<InventoryItem> allItems = inventoryItemRepository.findAll();
        return allItems.stream()
            .filter(item -> item.getQuantity() <= item.getReorderLevel() && item.getQuantity() > 0)
            .toList();
    }

    public List<InventoryItem> getOutOfStockItems() {
        return inventoryItemRepository.findAll().stream()
            .filter(item -> item.getQuantity() <= 0)
            .toList();
    }
}

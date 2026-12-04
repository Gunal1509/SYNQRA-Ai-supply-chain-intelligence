
package synqra.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import synqra.backend.entity.Supplier;
import synqra.backend.repository.SupplierRepository;
import synqra.backend.repository.UserRepository;

import java.util.List;
import java.util.Set;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("id", "name", "location", "status", "reliabilityScore");

    public SupplierService(
            SupplierRepository supplierRepository,
            UserRepository userRepository,
            ActivityLogService activityLogService) {

        this.supplierRepository = supplierRepository;
        this.userRepository = userRepository;
        this.activityLogService = activityLogService;
    }

    // GET ALL SUPPLIERS
    public List<Supplier> getSuppliers() {
        return supplierRepository.findAll();
    }

    // GET SUPPLIER BY ID
    public Supplier getSupplierById(Long id) {
        return supplierRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Supplier not found"));
    }

    // CREATE SUPPLIER + ACTIVITY LOG
    public Supplier createSupplier(Supplier supplier) {

        Supplier savedSupplier =
                supplierRepository.save(supplier);

        Long userId = getCurrentUserId();

        activityLogService.logActivity(
                userId,
                "CREATE",
                "SUPPLIER",
                savedSupplier.getId(),
                "Supplier created: " + savedSupplier.getName()
        );

        return savedSupplier;
    }

    // UPDATE SUPPLIER + ACTIVITY LOG
    public Supplier updateSupplier(Long id, Supplier supplier) {

        Supplier existingSupplier = supplierRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Supplier not found"));

        existingSupplier.setName(supplier.getName());
        existingSupplier.setContact(supplier.getContact());
        existingSupplier.setLocation(supplier.getLocation());
        existingSupplier.setReliabilityScore(
                supplier.getReliabilityScore());
        existingSupplier.setStatus(supplier.getStatus());

        Supplier updatedSupplier =
                supplierRepository.save(existingSupplier);

        Long userId = getCurrentUserId();

        activityLogService.logActivity(
                userId,
                "UPDATE",
                "SUPPLIER",
                updatedSupplier.getId(),
                "Supplier updated: " + updatedSupplier.getName()
        );

        return updatedSupplier;
    }

    // DELETE SUPPLIER
    public void deleteSupplier(Long id) {

        Supplier existingSupplier = supplierRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Supplier not found"));

        supplierRepository.delete(existingSupplier);
    }

    // GET PAGINATED SUPPLIERS
    public Page<Supplier> getSuppliersPaged(
            int page,
            int size,
            String search,
            String status,
            String sortBy,
            String direction) {

        page = Math.max(page, 0);

        if (!List.of(5, 10, 20).contains(size)) {
            size = 10;
        }

        if (sortBy == null ||
                !ALLOWED_SORT_FIELDS.contains(sortBy)) {
            sortBy = "id";
        }

        Sort.Direction sortDirection =
                "desc".equalsIgnoreCase(direction)
                        ? Sort.Direction.DESC
                        : Sort.Direction.ASC;

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(sortDirection, sortBy)
        );

        Specification<Supplier> specification =
                (root, query, criteriaBuilder) -> {

            var predicate = criteriaBuilder.conjunction();

            if (search != null && !search.trim().isEmpty()) {

                String keyword =
                        "%" + search.trim().toLowerCase() + "%";

                predicate = criteriaBuilder.and(
                        predicate,
                        criteriaBuilder.or(
                                criteriaBuilder.like(
                                        criteriaBuilder.lower(
                                                root.get("name")),
                                        keyword
                                ),
                                criteriaBuilder.like(
                                        criteriaBuilder.lower(
                                                root.get("location")),
                                        keyword
                                )
                        )
                );
            }

            if (status != null
                    && !status.isBlank()
                    && !"ALL".equalsIgnoreCase(status)) {

                predicate = criteriaBuilder.and(
                        predicate,
                        criteriaBuilder.equal(
                                criteriaBuilder.lower(
                                        root.get("status")),
                                status.trim().toLowerCase()
                        )
                );
            }

            return predicate;
        };

        return supplierRepository.findAll(specification, pageable);
    }

    // GET AUTHENTICATED USER ID
    private Long getCurrentUserId() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null) {
            return null;
        }

        return userRepository.findByEmail(authentication.getName())
                .map(user -> user.getId())
                .orElse(null);
    }
}

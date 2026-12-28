package com.learnflow.backend.auth;

import com.learnflow.backend.auth.domain.EmailCode;
import com.learnflow.backend.auth.domain.EmailCodePurpose;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface EmailCodeRepository extends JpaRepository<EmailCode, Long> {

    /** The live code, row-locked so parallel guesses cannot skip the attempt counter. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<EmailCode> findFirstByUser_IdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(
            Long userId, EmailCodePurpose purpose);

    Optional<EmailCode> findFirstByUser_IdAndPurposeOrderByCreatedAtDesc(
            Long userId, EmailCodePurpose purpose);

    long countByUser_IdAndPurposeAndCreatedAtAfter(
            Long userId, EmailCodePurpose purpose, Instant since);

    @Modifying
    @Query(
            "update EmailCode c set c.consumedAt = :now"
                    + " where c.user.id = :userId and c.purpose = :purpose"
                    + " and c.consumedAt is null")
    int consumeAllForUser(Long userId, EmailCodePurpose purpose, Instant now);

    @Modifying
    @Query("delete from EmailCode c where c.user.id = :userId and c.createdAt < :before")
    int deleteOlderThan(Long userId, Instant before);
}

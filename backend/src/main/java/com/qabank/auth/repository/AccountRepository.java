package com.qabank.auth.repository;

import com.qabank.auth.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, String> {

    boolean existsByAccountNumber(String accountNumber);

    Optional<Account> findByUserId(String userId);
}

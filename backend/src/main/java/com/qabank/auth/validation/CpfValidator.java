package com.qabank.auth.validation;

import org.springframework.stereotype.Component;

@Component
public class CpfValidator {

    public String sanitize(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replaceAll("\\D", "");
    }

    public boolean isValid(String raw) {
        String digits = sanitize(raw);
        if (digits.length() != 11) {
            return false;
        }

        if (allDigitsEqual(digits)) {
            return false;
        }

        int firstCheck = calculateCheckDigit(digits, 9, 10);
        if (firstCheck != (digits.charAt(9) - '0')) {
            return false;
        }

        int secondCheck = calculateCheckDigit(digits, 10, 11);
        return secondCheck == (digits.charAt(10) - '0');
    }

    private boolean allDigitsEqual(String digits) {
        char first = digits.charAt(0);
        for (int i = 1; i < digits.length(); i++) {
            if (digits.charAt(i) != first) {
                return false;
            }
        }
        return true;
    }

    private int calculateCheckDigit(String digits, int length, int initialWeight) {
        int sum = 0;
        for (int i = 0; i < length; i++) {
            sum += (digits.charAt(i) - '0') * (initialWeight - i);
        }
        int remainder = sum % 11;
        return remainder < 2 ? 0 : 11 - remainder;
    }
}

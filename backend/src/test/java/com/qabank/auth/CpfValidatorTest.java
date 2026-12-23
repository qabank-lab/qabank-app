package com.qabank.auth;

import com.qabank.auth.validation.CpfValidator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CpfValidatorTest {

    private final CpfValidator validator = new CpfValidator();

    @ParameterizedTest
    @ValueSource(strings = {
            "52998224725",
            "529.982.247-25",
            "11144477735",
            "111.444.777-35",
            "39053344705",
            "12345678909"
    })
    void shouldAcceptValidCpfs(String cpf) {
        assertTrue(validator.isValid(cpf));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "00000000000",
            "11111111111",
            "22222222222",
            "99999999999",
            "52998224724",
            "52998224715",
            "1234567890",
            "123456789012",
            "",
            "abc.def.ghi-jk"
    })
    void shouldRejectInvalidCpfs(String cpf) {
        assertFalse(validator.isValid(cpf));
    }

    @Test
    void shouldRejectNullCpf() {
        assertFalse(validator.isValid(null));
    }

    @Test
    void shouldSanitizeMaskCharacters() {
        assertEquals("52998224725", validator.sanitize("529.982.247-25"));
        assertEquals("", validator.sanitize(null));
    }
}

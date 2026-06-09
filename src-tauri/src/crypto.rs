use aes_gcm::{
    aead::{Aead, KeyInit, OsRng},
    Aes256Gcm, Nonce,
};
use argon2::Argon2;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use rand::RngCore;

/// Derive a 256-bit encryption key from a password using Argon2id.
///
/// The `salt` should be at least 16 bytes for security.
/// Uses 64 MiB memory cost, 3 iterations, and parallelism of 4.
pub fn derive_key(password: &str, salt: &[u8]) -> Vec<u8> {
    let params = argon2::Params::new(65536, 3, 4, Some(32))
        .expect("valid argon2 params");
    let argon2 = Argon2::new(argon2::Algorithm::Argon2id, argon2::Version::V0x13, params);

    let mut key = vec![0u8; 32];
    argon2
        .hash_password_into(password.as_bytes(), salt, &mut key)
        .expect("key derivation should not fail");
    key
}

/// Encrypt data using AES-256-GCM with a random 12-byte nonce.
///
/// Returns `nonce || ciphertext` (nonce prepended to the ciphertext).
/// The `key` must be exactly 32 bytes (256 bits).
pub fn encrypt(data: &[u8], key: &[u8]) -> Result<Vec<u8>, String> {
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| e.to_string())?;

    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher.encrypt(nonce, data).map_err(|e| e.to_string())?;

    let mut result = Vec::with_capacity(12 + ciphertext.len());
    result.extend_from_slice(&nonce_bytes);
    result.extend_from_slice(&ciphertext);

    Ok(result)
}

/// Decrypt data that was encrypted with [`encrypt`].
///
/// Expects the input to be `nonce (12 bytes) || ciphertext`.
/// The `key` must be exactly 32 bytes (256 bits).
pub fn decrypt(data: &[u8], key: &[u8]) -> Result<Vec<u8>, String> {
    if data.len() < 12 {
        return Err("Encrypted data is too short (missing nonce)".to_string());
    }

    let (nonce_bytes, ciphertext) = data.split_at(12);
    let nonce = Nonce::from_slice(nonce_bytes);
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| e.to_string())?;

    cipher.decrypt(nonce, ciphertext).map_err(|e| e.to_string())
}

/// Hash a password using Argon2id with a random 16-byte salt.
///
/// Returns a string in the format `base64(salt):base64(hash)`.
/// The hash is 32 bytes (256 bits).
pub fn hash_password(password: &str) -> String {
    let mut salt = [0u8; 16];
    OsRng.fill_bytes(&mut salt);

    let params = argon2::Params::new(65536, 3, 4, Some(32))
        .expect("valid argon2 params");
    let argon2 = Argon2::new(argon2::Algorithm::Argon2id, argon2::Version::V0x13, params);

    let mut hash = vec![0u8; 32];
    argon2
        .hash_password_into(password.as_bytes(), &salt, &mut hash)
        .expect("password hashing should not fail");

    let salt_b64 = STANDARD.encode(&salt);
    let hash_b64 = STANDARD.encode(&hash);

    format!("{}:{}", salt_b64, hash_b64)
}

/// Verify a password against a stored hash produced by [`hash_password`].
///
/// Parses the `base64(salt):base64(hash)` format, re-derives the hash
/// with the extracted salt, and performs a constant-time comparison.
pub fn verify_password(password: &str, encoded: &str) -> Result<bool, String> {
    let parts: Vec<&str> = encoded.split(':').collect();
    if parts.len() != 2 {
        return Err("Invalid hash format: expected base64(salt):base64(hash)".to_string());
    }

    let salt = STANDARD.decode(parts[0]).map_err(|e| e.to_string())?;
    let expected_hash = STANDARD.decode(parts[1]).map_err(|e| e.to_string())?;

    let params = argon2::Params::new(65536, 3, 4, Some(32))
        .expect("valid argon2 params");
    let argon2 = Argon2::new(argon2::Algorithm::Argon2id, argon2::Version::V0x13, params);

    let mut actual_hash = vec![0u8; 32];
    argon2
        .hash_password_into(password.as_bytes(), &salt, &mut actual_hash)
        .map_err(|e| e.to_string())?;

    // Constant-time comparison to prevent timing side-channel attacks.
    // Both hashes are always 32 bytes from Argon2, so length check is safe.
    Ok(ct_eq(&actual_hash, &expected_hash))
}

/// Constant-time byte comparison. Returns true iff `a == b`.
/// Both slices should be the same length for meaningful results.
fn ct_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_encrypt_decrypt_roundtrip() {
        let key = derive_key("test-password", b"test-salt-16byte");
        let plaintext = b"Hello, KeyVault!";
        let encrypted = encrypt(plaintext, &key).unwrap();
        let decrypted = decrypt(&encrypted, &key).unwrap();
        assert_eq!(decrypted, plaintext);
    }

    #[test]
    fn test_decrypt_with_wrong_key() {
        let key1 = derive_key("password-1", b"salt-1-16-bytes!");
        let key2 = derive_key("password-2", b"salt-2-16-bytes!");
        let encrypted = encrypt(b"secret data", &key1).unwrap();
        assert!(decrypt(&encrypted, &key2).is_err());
    }

    #[test]
    fn test_hash_and_verify_password() {
        let hash = hash_password("my-secure-password");
        assert!(hash.contains(':'));
        assert!(verify_password("my-secure-password", &hash).unwrap());
        assert!(!verify_password("wrong-password", &hash).unwrap());
    }

    #[test]
    fn test_decrypt_too_short_data() {
        let key = derive_key("test", b"salt-salt-salt-s");
        assert!(decrypt(&[0u8; 5], &key).is_err());
    }
}

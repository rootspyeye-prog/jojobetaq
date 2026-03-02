"""
Iteration 20 Tests - Receipt Upload and Telegram Integration
Tests:
1. POST /api/wallet/upload-receipt - accepts PDF/PNG/JPEG, rejects other types, enforces 5MB limit
2. POST /api/wallet/deposit - now includes receipt_file_id, receipt_path, receipt_filename fields
3. GET /api/files/download - downloads uploaded receipt file
4. GET /api/admin/settings/telegram - returns telegram config
5. POST /api/admin/settings/telegram - saves bot_token, chat_id, enabled
6. POST /api/admin/settings/telegram/test - sends test message (returns proper error without real bot)
7. GET /api/admin/transactions - receipts shown for deposits with receipt_path
"""
import pytest
import requests
import os
import io
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    BASE_URL = "https://bet-slip-preview.preview.emergentagent.com"

ADMIN_PASSWORD = "admin123"


class TestReceiptUpload:
    """Tests for receipt upload endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Register a test user and get token"""
        self.username = f"TEST_receipt_{uuid.uuid4().hex[:8]}"
        self.email = f"{self.username}@test.com"
        self.password = "testpass123"
        
        # Register user
        reg_res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": self.username,
            "email": self.email,
            "password": self.password
        })
        assert reg_res.status_code == 200, f"Registration failed: {reg_res.text}"
        data = reg_res.json()
        self.token = data["token"]
        self.user_id = data["user"]["id"]
        
        yield
        
    def test_upload_png_file_success(self):
        """Test uploading a PNG file succeeds"""
        # Create a simple PNG file (1x1 pixel red)
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,  # PNG signature
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,  # IHDR chunk
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,  # 1x1
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
            0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,  # IDAT chunk
            0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
            0x00, 0x00, 0x03, 0x00, 0x01, 0x00, 0x05, 0xFE,
            0xD4, 0xEF, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,  # IEND chunk
            0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
        ])
        
        files = {'file': ('receipt.png', io.BytesIO(png_data), 'image/png')}
        res = requests.post(
            f"{BASE_URL}/api/wallet/upload-receipt",
            files=files,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        
        assert res.status_code == 200, f"Upload failed: {res.text}"
        data = res.json()
        assert "file_id" in data, "Response should contain file_id"
        assert "filename" in data, "Response should contain filename"
        assert "storage_path" in data, "Response should contain storage_path"
        assert data["filename"] == "receipt.png", "Filename should match"
        print(f"PASS: PNG upload succeeded - file_id: {data['file_id']}")
        
    def test_upload_jpeg_file_success(self):
        """Test uploading a JPEG file succeeds"""
        # Minimal JPEG (red 1x1 pixel)
        jpeg_data = bytes([
            0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46,
            0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
            0x00, 0x01, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
            0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08,
            0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0A, 0x0C,
            0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
            0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D,
            0x1A, 0x1C, 0x1C, 0x20, 0x24, 0x2E, 0x27, 0x20,
            0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
            0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27,
            0x39, 0x3D, 0x38, 0x32, 0x3C, 0x2E, 0x33, 0x34,
            0x32, 0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01,
            0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xFF, 0xC4,
            0x00, 0x1F, 0x00, 0x00, 0x01, 0x05, 0x01, 0x01,
            0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00,
            0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04,
            0x05, 0x06, 0x07, 0x08, 0x09, 0x0A, 0x0B, 0xFF,
            0xC4, 0x00, 0xB5, 0x10, 0x00, 0x02, 0x01, 0x03,
            0x03, 0x02, 0x04, 0x03, 0x05, 0x05, 0x04, 0x04,
            0x00, 0x00, 0x01, 0x7D, 0x01, 0x02, 0x03, 0x00,
            0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06,
            0x13, 0x51, 0x61, 0x07, 0x22, 0x71, 0x14, 0x32,
            0x81, 0x91, 0xA1, 0x08, 0x23, 0x42, 0xB1, 0xC1,
            0x15, 0x52, 0xD1, 0xF0, 0x24, 0x33, 0x62, 0x72,
            0x82, 0x09, 0x0A, 0x16, 0x17, 0x18, 0x19, 0x1A,
            0x25, 0x26, 0x27, 0x28, 0x29, 0x2A, 0x34, 0x35,
            0x36, 0x37, 0x38, 0x39, 0x3A, 0x43, 0x44, 0x45,
            0x46, 0x47, 0x48, 0x49, 0x4A, 0x53, 0x54, 0x55,
            0x56, 0x57, 0x58, 0x59, 0x5A, 0x63, 0x64, 0x65,
            0x66, 0x67, 0x68, 0x69, 0x6A, 0x73, 0x74, 0x75,
            0x76, 0x77, 0x78, 0x79, 0x7A, 0x83, 0x84, 0x85,
            0x86, 0x87, 0x88, 0x89, 0x8A, 0x92, 0x93, 0x94,
            0x95, 0x96, 0x97, 0x98, 0x99, 0x9A, 0xA2, 0xA3,
            0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xB2,
            0xB3, 0xB4, 0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBA,
            0xC2, 0xC3, 0xC4, 0xC5, 0xC6, 0xC7, 0xC8, 0xC9,
            0xCA, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8,
            0xD9, 0xDA, 0xE1, 0xE2, 0xE3, 0xE4, 0xE5, 0xE6,
            0xE7, 0xE8, 0xE9, 0xEA, 0xF1, 0xF2, 0xF3, 0xF4,
            0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFF, 0xDA,
            0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00,
            0xFB, 0xD5, 0xDB, 0x20, 0xA8, 0xF1, 0x58, 0xBF,
            0xFF, 0xD9
        ])
        
        files = {'file': ('receipt.jpeg', io.BytesIO(jpeg_data), 'image/jpeg')}
        res = requests.post(
            f"{BASE_URL}/api/wallet/upload-receipt",
            files=files,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        
        assert res.status_code == 200, f"JPEG upload failed: {res.text}"
        print("PASS: JPEG upload succeeded")
        
    def test_upload_pdf_file_success(self):
        """Test uploading a PDF file succeeds"""
        # Minimal PDF
        pdf_data = b"""%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj
3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R>>endobj
xref
0 4
0000000000 65535 f 
0000000009 00000 n 
0000000052 00000 n 
0000000101 00000 n 
trailer<</Size 4/Root 1 0 R>>
startxref
170
%%EOF"""
        
        files = {'file': ('receipt.pdf', io.BytesIO(pdf_data), 'application/pdf')}
        res = requests.post(
            f"{BASE_URL}/api/wallet/upload-receipt",
            files=files,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        
        assert res.status_code == 200, f"PDF upload failed: {res.text}"
        print("PASS: PDF upload succeeded")
        
    def test_upload_invalid_type_rejected(self):
        """Test that non-allowed file types are rejected"""
        # Try to upload a text file
        txt_data = b"This is a plain text file"
        
        files = {'file': ('receipt.txt', io.BytesIO(txt_data), 'text/plain')}
        res = requests.post(
            f"{BASE_URL}/api/wallet/upload-receipt",
            files=files,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        
        assert res.status_code == 400, f"Expected 400 for invalid type, got {res.status_code}"
        data = res.json()
        assert "PDF" in data.get("detail", "") or "png" in data.get("detail", "").lower() or "jpeg" in data.get("detail", "").lower(), \
            f"Error should mention allowed types: {data}"
        print(f"PASS: Invalid file type rejected - {data['detail']}")
        
    def test_upload_requires_auth(self):
        """Test that upload requires authentication"""
        files = {'file': ('receipt.png', io.BytesIO(b"fake"), 'image/png')}
        res = requests.post(f"{BASE_URL}/api/wallet/upload-receipt", files=files)
        
        assert res.status_code == 401 or res.status_code == 403, \
            f"Expected 401/403, got {res.status_code}"
        print("PASS: Upload requires authentication")


class TestDepositWithReceipt:
    """Tests for deposit endpoint with receipt fields"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test user, admin token, and payment method"""
        # Register user
        self.username = f"TEST_deposit_{uuid.uuid4().hex[:8]}"
        reg_res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": self.username,
            "email": f"{self.username}@test.com",
            "password": "testpass123"
        })
        assert reg_res.status_code == 200
        data = reg_res.json()
        self.user_token = data["token"]
        self.user_id = data["user"]["id"]
        
        # Admin login
        admin_res = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert admin_res.status_code == 200
        self.admin_token = admin_res.json()["token"]
        
        # Get payment methods
        methods_res = requests.get(f"{BASE_URL}/api/admin/payment-methods", 
                                   headers={"Authorization": f"Bearer {self.admin_token}"})
        methods = methods_res.json().get("methods", [])
        
        if methods:
            self.method_id = methods[0]["id"]
            self.method_name = methods[0]["name"]
        else:
            # Create a payment method
            create_res = requests.post(f"{BASE_URL}/api/admin/payment-methods", 
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json={
                    "name": "Test Havale",
                    "category": "Havale",
                    "min_amount": 100,
                    "max_amount": 10000,
                    "is_active": True
                })
            assert create_res.status_code == 200, f"Failed to create payment method: {create_res.text}"
            self.method_id = create_res.json()["method"]["id"]
            self.method_name = "Test Havale"
            
        yield
        
    def test_deposit_with_receipt_fields(self):
        """Test deposit endpoint accepts receipt fields"""
        # First upload a receipt
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
            0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
            0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
            0x00, 0x00, 0x03, 0x00, 0x01, 0x00, 0x05, 0xFE,
            0xD4, 0xEF, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
            0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
        ])
        
        files = {'file': ('dekont.png', io.BytesIO(png_data), 'image/png')}
        upload_res = requests.post(
            f"{BASE_URL}/api/wallet/upload-receipt",
            files=files,
            headers={"Authorization": f"Bearer {self.user_token}"}
        )
        assert upload_res.status_code == 200, f"Upload failed: {upload_res.text}"
        upload_data = upload_res.json()
        
        # Create deposit with receipt info
        deposit_res = requests.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {self.user_token}", "Content-Type": "application/json"},
            json={
                "amount": 500,
                "method_id": self.method_id,
                "receipt_file_id": upload_data["file_id"],
                "receipt_path": upload_data["storage_path"],
                "receipt_filename": upload_data["filename"]
            }
        )
        
        assert deposit_res.status_code == 200, f"Deposit failed: {deposit_res.text}"
        data = deposit_res.json()
        assert "transaction" in data, "Response should contain transaction"
        tx = data["transaction"]
        assert tx.get("receipt_file_id") == upload_data["file_id"], "receipt_file_id should match"
        assert tx.get("receipt_path") == upload_data["storage_path"], "receipt_path should match"
        assert tx.get("receipt_filename") == upload_data["filename"], "receipt_filename should match"
        print(f"PASS: Deposit with receipt fields - tx_id: {tx['id']}")
        return tx["id"]
        
    def test_deposit_without_receipt_allowed(self):
        """Test deposit without receipt is also allowed (initial deposit call)"""
        deposit_res = requests.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {self.user_token}", "Content-Type": "application/json"},
            json={
                "amount": 200,
                "method_id": self.method_id
            }
        )
        
        assert deposit_res.status_code == 200, f"Deposit without receipt failed: {deposit_res.text}"
        data = deposit_res.json()
        tx = data["transaction"]
        # These fields should be empty/null
        assert tx.get("receipt_file_id", "") == "", "receipt_file_id should be empty"
        assert tx.get("receipt_path", "") == "", "receipt_path should be empty"
        print("PASS: Deposit without receipt fields also works")


class TestFileDownload:
    """Tests for file download endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup: register user, upload file"""
        self.username = f"TEST_download_{uuid.uuid4().hex[:8]}"
        reg_res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": self.username,
            "email": f"{self.username}@test.com",
            "password": "testpass123"
        })
        assert reg_res.status_code == 200
        self.token = reg_res.json()["token"]
        
        # Upload a file to get the storage path
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
            0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
            0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
            0x00, 0x00, 0x03, 0x00, 0x01, 0x00, 0x05, 0xFE,
            0xD4, 0xEF, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
            0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
        ])
        
        files = {'file': ('test_download.png', io.BytesIO(png_data), 'image/png')}
        upload_res = requests.post(
            f"{BASE_URL}/api/wallet/upload-receipt",
            files=files,
            headers={"Authorization": f"Bearer {self.token}"}
        )
        assert upload_res.status_code == 200
        self.storage_path = upload_res.json()["storage_path"]
        
        yield
        
    def test_download_with_auth_query_param(self):
        """Test downloading file with auth token in query param"""
        res = requests.get(
            f"{BASE_URL}/api/files/download",
            params={"path": self.storage_path, "auth": self.token}
        )
        
        assert res.status_code == 200, f"Download failed: {res.text}"
        assert len(res.content) > 0, "Downloaded file should not be empty"
        # PNG files start with specific signature
        assert res.content[:4] == b'\x89PNG', "Downloaded content should be valid PNG"
        print(f"PASS: File download succeeded - {len(res.content)} bytes")
        
    def test_download_requires_auth(self):
        """Test that download requires authentication"""
        res = requests.get(
            f"{BASE_URL}/api/files/download",
            params={"path": self.storage_path}
        )
        
        assert res.status_code == 401, f"Expected 401, got {res.status_code}"
        print("PASS: Download requires authentication")
        
    def test_download_invalid_path_returns_404(self):
        """Test that invalid path returns 404"""
        res = requests.get(
            f"{BASE_URL}/api/files/download",
            params={"path": "invalid/path/to/file.png", "auth": self.token}
        )
        
        assert res.status_code == 404, f"Expected 404, got {res.status_code}"
        print("PASS: Invalid path returns 404")


class TestTelegramSettings:
    """Tests for Telegram admin settings endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Login as admin"""
        admin_res = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert admin_res.status_code == 200
        self.admin_token = admin_res.json()["token"]
        yield
        
    def test_get_telegram_settings(self):
        """Test GET /api/admin/settings/telegram returns config"""
        res = requests.get(
            f"{BASE_URL}/api/admin/settings/telegram",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert res.status_code == 200, f"GET telegram settings failed: {res.text}"
        data = res.json()
        assert "bot_token" in data, "Response should have bot_token"
        assert "chat_id" in data, "Response should have chat_id"
        assert "enabled" in data, "Response should have enabled"
        print(f"PASS: GET telegram settings - enabled: {data['enabled']}")
        
    def test_save_telegram_settings(self):
        """Test POST /api/admin/settings/telegram saves config"""
        test_bot_token = f"TEST_BOT_TOKEN_{uuid.uuid4().hex[:8]}"
        test_chat_id = "-100123456789"
        
        res = requests.post(
            f"{BASE_URL}/api/admin/settings/telegram",
            headers={"Authorization": f"Bearer {self.admin_token}", "Content-Type": "application/json"},
            json={
                "bot_token": test_bot_token,
                "chat_id": test_chat_id,
                "enabled": True
            }
        )
        
        assert res.status_code == 200, f"POST telegram settings failed: {res.text}"
        
        # Verify saved
        get_res = requests.get(
            f"{BASE_URL}/api/admin/settings/telegram",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        data = get_res.json()
        assert data["bot_token"] == test_bot_token, "bot_token should be saved"
        assert data["chat_id"] == test_chat_id, "chat_id should be saved"
        assert data["enabled"] == True, "enabled should be True"
        print("PASS: Telegram settings saved and verified")
        
    def test_telegram_test_requires_settings(self):
        """Test that telegram test fails gracefully without proper settings"""
        # First clear settings
        requests.post(
            f"{BASE_URL}/api/admin/settings/telegram",
            headers={"Authorization": f"Bearer {self.admin_token}", "Content-Type": "application/json"},
            json={"bot_token": "", "chat_id": "", "enabled": False}
        )
        
        res = requests.post(
            f"{BASE_URL}/api/admin/settings/telegram/test",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        # Should return 400 since settings are empty
        assert res.status_code == 400, f"Expected 400 without settings, got {res.status_code}"
        data = res.json()
        assert "detail" in data, "Should have error detail"
        print(f"PASS: Telegram test fails gracefully - {data['detail']}")
        
    def test_telegram_test_with_invalid_token(self):
        """Test telegram test returns proper error with invalid token"""
        # Set invalid but non-empty token
        requests.post(
            f"{BASE_URL}/api/admin/settings/telegram",
            headers={"Authorization": f"Bearer {self.admin_token}", "Content-Type": "application/json"},
            json={"bot_token": "invalid_token", "chat_id": "-100123456789", "enabled": True}
        )
        
        res = requests.post(
            f"{BASE_URL}/api/admin/settings/telegram/test",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        # Will fail with Telegram API error or 504 timeout
        assert res.status_code in [400, 504], f"Expected 400/504 with invalid token, got {res.status_code}: {res.text}"
        print(f"PASS: Telegram test with invalid token returns {res.status_code}")
        
    def test_telegram_settings_require_admin(self):
        """Test that telegram endpoints require admin auth"""
        res = requests.get(f"{BASE_URL}/api/admin/settings/telegram")
        assert res.status_code in [401, 403], f"Expected 401/403, got {res.status_code}"
        
        res = requests.post(f"{BASE_URL}/api/admin/settings/telegram", json={})
        assert res.status_code in [401, 403, 422], f"Expected 401/403/422, got {res.status_code}"
        print("PASS: Telegram endpoints require admin auth")


class TestAdminTransactionsReceipt:
    """Tests for admin transactions showing receipt download"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Create a deposit with receipt"""
        # Register user
        self.username = f"TEST_admin_tx_{uuid.uuid4().hex[:8]}"
        reg_res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": self.username,
            "email": f"{self.username}@test.com",
            "password": "testpass123"
        })
        assert reg_res.status_code == 200
        self.user_token = reg_res.json()["token"]
        
        # Admin login
        admin_res = requests.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
        assert admin_res.status_code == 200
        self.admin_token = admin_res.json()["token"]
        
        # Get a payment method
        methods_res = requests.get(f"{BASE_URL}/api/admin/payment-methods", 
                                   headers={"Authorization": f"Bearer {self.admin_token}"})
        methods = methods_res.json().get("methods", [])
        if methods:
            self.method_id = methods[0]["id"]
        else:
            # Create one
            create_res = requests.post(f"{BASE_URL}/api/admin/payment-methods",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json={"name": "Test", "category": "Havale", "min_amount": 100, "max_amount": 10000, "is_active": True})
            self.method_id = create_res.json()["method"]["id"]
            
        # Upload receipt and create deposit
        png_data = bytes([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
            0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
            0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
            0x00, 0x00, 0x03, 0x00, 0x01, 0x00, 0x05, 0xFE,
            0xD4, 0xEF, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
            0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
        ])
        
        files = {'file': ('admin_test_receipt.png', io.BytesIO(png_data), 'image/png')}
        upload_res = requests.post(
            f"{BASE_URL}/api/wallet/upload-receipt",
            files=files,
            headers={"Authorization": f"Bearer {self.user_token}"}
        )
        assert upload_res.status_code == 200
        upload_data = upload_res.json()
        
        deposit_res = requests.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {self.user_token}", "Content-Type": "application/json"},
            json={
                "amount": 300,
                "method_id": self.method_id,
                "receipt_file_id": upload_data["file_id"],
                "receipt_path": upload_data["storage_path"],
                "receipt_filename": upload_data["filename"]
            }
        )
        assert deposit_res.status_code == 200
        self.tx_id = deposit_res.json()["transaction"]["id"]
        self.receipt_path = upload_data["storage_path"]
        self.receipt_filename = upload_data["filename"]
        
        yield
        
    def test_admin_transactions_show_receipt(self):
        """Test that admin can see receipt info in transactions"""
        res = requests.get(
            f"{BASE_URL}/api/admin/transactions",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert res.status_code == 200, f"GET admin transactions failed: {res.text}"
        data = res.json()
        txs = data.get("transactions", [])
        
        # Find our transaction
        our_tx = next((t for t in txs if t.get("id") == self.tx_id), None)
        assert our_tx is not None, f"Transaction {self.tx_id} not found in admin transactions"
        
        assert our_tx.get("receipt_path") == self.receipt_path, "receipt_path should match"
        assert our_tx.get("receipt_filename") == self.receipt_filename, "receipt_filename should match"
        print(f"PASS: Admin transactions show receipt - {our_tx['receipt_filename']}")
        
    def test_admin_can_download_receipt(self):
        """Test that admin can download the receipt"""
        res = requests.get(
            f"{BASE_URL}/api/files/download",
            params={"path": self.receipt_path, "auth": self.admin_token}
        )
        
        assert res.status_code == 200, f"Admin download failed: {res.text}"
        assert res.content[:4] == b'\x89PNG', "Downloaded content should be valid PNG"
        print("PASS: Admin can download receipt file")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])

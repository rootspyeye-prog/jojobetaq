import requests
import sys
import json
from datetime import datetime

class JojobetAPITester:
    def __init__(self):
        # Use the public endpoint from frontend .env
        self.base_url = "https://bet-slip-preview.preview.emergentagent.com/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=10):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=timeout)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ PASSED - {name}")
                
                # Try to parse JSON response
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 200:
                        print(f"   Response: {response_data}")
                    elif isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                    else:
                        print(f"   Response: Data received (length: {len(str(response_data))})")
                except:
                    print(f"   Response: Non-JSON or empty response")
                    
            else:
                print(f"❌ FAILED - {name}")
                print(f"   Expected status: {expected_status}, Got: {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error response: {error_data}")
                except:
                    print(f"   Error text: {response.text[:200]}")

            self.results.append({
                "test": name,
                "status": "PASSED" if success else "FAILED",
                "expected": expected_status,
                "actual": response.status_code,
                "url": url
            })
            
            return success, response

        except Exception as e:
            print(f"❌ FAILED - {name}")
            print(f"   Error: {str(e)}")
            self.results.append({
                "test": name,
                "status": "ERROR",
                "error": str(e),
                "url": url
            })
            return False, None

    def test_basic_endpoints(self):
        """Test basic API connectivity"""
        print("\n" + "="*50)
        print("🚀 TESTING BASIC API ENDPOINTS")
        print("="*50)
        
        # Test root API endpoint
        success, response = self.run_test("API Root", "GET", "", 200)
        
        # Test games endpoint
        success, response = self.run_test("Games Endpoint", "GET", "games", 200)
        
        # Test categories endpoint
        success, response = self.run_test("Categories Endpoint", "GET", "categories", 200)
        
        # Test status endpoint  
        success, response = self.run_test("Status Endpoint", "GET", "status", 200)

    def test_user_authentication(self):
        """Test user registration and login"""
        print("\n" + "="*50)
        print("👤 TESTING USER AUTHENTICATION")
        print("="*50)
        
        # Generate unique test user
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        test_user = {
            "username": f"testuser_{timestamp}",
            "email": f"test_{timestamp}@example.com",
            "phone": "905551234567",
            "password": "TestPass123!"
        }
        
        # Test user registration
        success, response = self.run_test(
            "User Registration", 
            "POST", 
            "auth/register", 
            200, 
            test_user
        )
        
        if success:
            # Test user login with correct credentials
            login_data = {
                "username": test_user["username"],
                "password": test_user["password"]
            }
            success, response = self.run_test(
                "User Login (Valid)", 
                "POST", 
                "auth/login", 
                200, 
                login_data
            )
        
        # Test login with invalid credentials
        invalid_login = {
            "username": "nonexistent_user",
            "password": "wrong_password"
        }
        success, response = self.run_test(
            "User Login (Invalid)", 
            "POST", 
            "auth/login", 
            401, 
            invalid_login
        )

    def test_data_endpoints(self):
        """Test data creation and management"""
        print("\n" + "="*50)
        print("🎮 TESTING DATA MANAGEMENT")
        print("="*50)
        
        # Test seeding data
        success, response = self.run_test("Seed Data", "POST", "seed", 200)
        
        # Test games by category
        success, response = self.run_test(
            "Games by Category", 
            "GET", 
            "games/turkce-casino", 
            200
        )
        
        # Test creating a status check
        status_data = {
            "client_name": "test_client"
        }
        success, response = self.run_test(
            "Create Status Check", 
            "POST", 
            "status", 
            200, 
            status_data
        )

    def print_summary(self):
        """Print test summary"""
        print("\n" + "="*60)
        print("📊 TEST SUMMARY")
        print("="*60)
        print(f"Total tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        # Print failed tests
        failed_tests = [r for r in self.results if r["status"] != "PASSED"]
        if failed_tests:
            print(f"\n❌ FAILED TESTS ({len(failed_tests)}):")
            for test in failed_tests:
                error_msg = test.get('error', f"Expected {test.get('expected')}, got {test.get('actual')}")
                print(f"   • {test['test']}: {error_msg}")
        
        return self.tests_passed == self.tests_run

def main():
    """Run all API tests"""
    print("🧪 Starting Jojobet API Tests...")
    print("=" * 60)
    
    tester = JojobetAPITester()
    
    try:
        # Run all test suites
        tester.test_basic_endpoints()
        tester.test_user_authentication() 
        tester.test_data_endpoints()
        
        # Print final summary
        all_passed = tester.print_summary()
        
        if all_passed:
            print("\n🎉 All tests passed!")
            return 0
        else:
            print(f"\n⚠️  Some tests failed. Check the results above.")
            return 1
            
    except Exception as e:
        print(f"\n💥 Test suite failed with error: {e}")
        return 1

if __name__ == "__main__":
    sys.exit(main())
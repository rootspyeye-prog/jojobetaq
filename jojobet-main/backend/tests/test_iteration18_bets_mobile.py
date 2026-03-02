"""
Iteration 18 - Testing mobile responsiveness and bet placement functionality
Tests:
1. POST /api/bets/place - Place bet with valid data, insufficient balance, no token
2. GET /api/bets/history - Get user's bet history
3. User registration and balance management for bet testing
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestBetPlacementAPI:
    """Test bet placement endpoints"""
    
    @pytest.fixture(scope="class")
    def test_user_token(self):
        """Create a test user and return token"""
        username = f"TEST_bet18_{uuid.uuid4().hex[:8]}"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "testpass123"
        })
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        return data["token"], data["user"]["id"], username
    
    @pytest.fixture(scope="class")
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "admin123"
        })
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        return response.json()["token"]
    
    def test_place_bet_no_token(self):
        """Place bet without authentication should fail"""
        response = requests.post(f"{BASE_URL}/api/bets/place", json={
            "selections": [
                {"fixtureId": 1, "homeTeam": "Team A", "awayTeam": "Team B", "league": "Test League", "market": "1X2", "value": "1", "odd": 1.5}
            ],
            "stake": 10
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Place bet without token returns 401")
    
    def test_place_bet_insufficient_balance(self, test_user_token):
        """Place bet with insufficient balance should fail"""
        token, user_id, username = test_user_token
        
        # Try to place bet with stake higher than balance (new user has 0 balance)
        response = requests.post(f"{BASE_URL}/api/bets/place", 
            headers={"Authorization": f"Bearer {token}"},
            json={
                "selections": [
                    {"fixtureId": 12345, "homeTeam": "Test Home", "awayTeam": "Test Away", "league": "Test League", "market": "1X2", "value": "1", "odd": 2.0}
                ],
                "stake": 100
            })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "bakiye" in data.get("detail", "").lower() or "balance" in data.get("detail", "").lower(), f"Expected balance error, got: {data}"
        print("✓ Place bet with insufficient balance returns 400 with balance error")
    
    def test_place_bet_invalid_stake(self, test_user_token):
        """Place bet with invalid stake should fail"""
        token, user_id, username = test_user_token
        
        response = requests.post(f"{BASE_URL}/api/bets/place",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "selections": [
                    {"fixtureId": 12345, "homeTeam": "Test Home", "awayTeam": "Test Away", "league": "Test League", "market": "1X2", "value": "1", "odd": 2.0}
                ],
                "stake": 0
            })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Place bet with zero stake returns 400")
    
    def test_place_bet_no_selections(self, test_user_token):
        """Place bet with no selections should fail"""
        token, user_id, username = test_user_token
        
        response = requests.post(f"{BASE_URL}/api/bets/place",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "selections": [],
                "stake": 10
            })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Place bet with no selections returns 400")
    
    def test_place_bet_success(self, test_user_token, admin_token):
        """Place bet with sufficient balance should succeed"""
        token, user_id, username = test_user_token
        
        # First add balance using admin
        add_balance_response = requests.post(
            f"{BASE_URL}/api/admin/users/{user_id}/balance",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"amount": 500, "note": "Test balance for bet placement"}
        )
        assert add_balance_response.status_code == 200, f"Failed to add balance: {add_balance_response.text}"
        new_balance = add_balance_response.json()["balance"]
        print(f"✓ Added 500 TL balance. New balance: {new_balance}")
        
        # Now place bet
        bet_stake = 50
        bet_selections = [
            {"fixtureId": 99999, "homeTeam": "Test Home", "awayTeam": "Test Away", "league": "Test League", "market": "1X2", "value": "1", "odd": 2.5}
        ]
        
        response = requests.post(f"{BASE_URL}/api/bets/place",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "selections": bet_selections,
                "stake": bet_stake
            })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "bet_id" in data, "Response should contain bet_id"
        assert "total_odd" in data, "Response should contain total_odd"
        assert "potential_win" in data, "Response should contain potential_win"
        assert "new_balance" in data, "Response should contain new_balance"
        
        # Verify calculations
        assert data["total_odd"] == 2.5, f"Expected total_odd 2.5, got {data['total_odd']}"
        assert data["potential_win"] == 125.0, f"Expected potential_win 125, got {data['potential_win']}"
        assert data["new_balance"] == new_balance - bet_stake, f"Expected new_balance {new_balance - bet_stake}, got {data['new_balance']}"
        
        print(f"✓ Bet placed successfully. Bet ID: {data['bet_id']}, Potential win: {data['potential_win']}, New balance: {data['new_balance']}")
        return data["bet_id"]
    
    def test_place_bet_multi_selections(self, test_user_token, admin_token):
        """Place bet with multiple selections"""
        token, user_id, username = test_user_token
        
        # Check current balance
        balance_response = requests.get(f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {token}"})
        current_balance = balance_response.json().get("balance", 0)
        
        # Add more balance if needed
        if current_balance < 100:
            requests.post(
                f"{BASE_URL}/api/admin/users/{user_id}/balance",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={"amount": 200, "note": "Additional test balance"}
            )
        
        # Place bet with multiple selections
        bet_selections = [
            {"fixtureId": 11111, "homeTeam": "Team A", "awayTeam": "Team B", "league": "League 1", "market": "1X2", "value": "1", "odd": 1.5},
            {"fixtureId": 22222, "homeTeam": "Team C", "awayTeam": "Team D", "league": "League 2", "market": "OU", "value": "UST", "odd": 1.8},
            {"fixtureId": 33333, "homeTeam": "Team E", "awayTeam": "Team F", "league": "League 3", "market": "BTTS", "value": "Evet", "odd": 2.0}
        ]
        
        response = requests.post(f"{BASE_URL}/api/bets/place",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "selections": bet_selections,
                "stake": 25
            })
        
        assert response.status_code == 200, f"Multi-selection bet failed: {response.text}"
        data = response.json()
        
        # Verify combined odds: 1.5 * 1.8 * 2.0 = 5.4
        expected_total_odd = round(1.5 * 1.8 * 2.0, 2)
        assert data["total_odd"] == expected_total_odd, f"Expected total_odd {expected_total_odd}, got {data['total_odd']}"
        print(f"✓ Multi-selection bet placed. Total odd: {data['total_odd']}, Potential win: {data['potential_win']}")


class TestBetHistoryAPI:
    """Test bet history endpoint"""
    
    @pytest.fixture(scope="class")
    def user_with_bets(self):
        """Create user, add balance, place bets, return token"""
        username = f"TEST_history18_{uuid.uuid4().hex[:8]}"
        
        # Register
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "testpass123"
        })
        assert reg_response.status_code == 200
        user_data = reg_response.json()
        token = user_data["token"]
        user_id = user_data["user"]["id"]
        
        # Admin login for balance
        admin_response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        admin_token = admin_response.json()["token"]
        
        # Add balance
        requests.post(
            f"{BASE_URL}/api/admin/users/{user_id}/balance",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"amount": 1000, "note": "Test balance"}
        )
        
        # Place a few bets
        for i in range(3):
            requests.post(f"{BASE_URL}/api/bets/place",
                headers={"Authorization": f"Bearer {token}"},
                json={
                    "selections": [
                        {"fixtureId": 10000 + i, "homeTeam": f"Home{i}", "awayTeam": f"Away{i}", "league": f"League{i}", "market": "1X2", "value": "1", "odd": 1.5 + (i * 0.1)}
                    ],
                    "stake": 10 + i
                })
        
        return token, user_id
    
    def test_get_bet_history_no_token(self):
        """Get bet history without token should fail"""
        response = requests.get(f"{BASE_URL}/api/bets/history")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Get bet history without token returns 401")
    
    def test_get_bet_history_with_token(self, user_with_bets):
        """Get bet history with valid token should return bets"""
        token, user_id = user_with_bets
        
        response = requests.get(f"{BASE_URL}/api/bets/history",
            headers={"Authorization": f"Bearer {token}"})
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "bets" in data, "Response should contain 'bets' array"
        assert isinstance(data["bets"], list), "Bets should be a list"
        assert len(data["bets"]) >= 3, f"Expected at least 3 bets, got {len(data['bets'])}"
        
        # Verify bet structure
        bet = data["bets"][0]
        required_fields = ["id", "user_id", "selections", "stake", "total_odd", "potential_win", "status", "created_at"]
        for field in required_fields:
            assert field in bet, f"Bet should contain '{field}'"
        
        print(f"✓ Get bet history returns {len(data['bets'])} bets with correct structure")
    
    def test_bet_history_sorted_desc(self, user_with_bets):
        """Bet history should be sorted by created_at descending"""
        token, user_id = user_with_bets
        
        response = requests.get(f"{BASE_URL}/api/bets/history",
            headers={"Authorization": f"Bearer {token}"})
        
        data = response.json()
        bets = data["bets"]
        
        if len(bets) >= 2:
            for i in range(len(bets) - 1):
                assert bets[i]["created_at"] >= bets[i+1]["created_at"], "Bets should be sorted by created_at desc"
        
        print("✓ Bet history is sorted by created_at descending")


class TestFootballAPI:
    """Test football/sports data endpoints"""
    
    def test_get_live_matches(self):
        """Get live matches"""
        response = requests.get(f"{BASE_URL}/api/football/live")
        assert response.status_code == 200, f"Live matches failed: {response.status_code}"
        data = response.json()
        assert "leagues" in data, "Response should contain 'leagues'"
        print(f"✓ GET /api/football/live returns {len(data['leagues'])} leagues")
    
    def test_get_fixtures_today(self):
        """Get fixtures for today"""
        from datetime import date
        today = date.today().isoformat()
        response = requests.get(f"{BASE_URL}/api/football/fixtures?date={today}")
        assert response.status_code == 200, f"Fixtures failed: {response.status_code}"
        data = response.json()
        assert "leagues" in data, "Response should contain 'leagues'"
        print(f"✓ GET /api/football/fixtures returns {len(data['leagues'])} leagues for today")
    
    def test_get_fixtures_tomorrow(self):
        """Get fixtures for tomorrow"""
        from datetime import date, timedelta
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        response = requests.get(f"{BASE_URL}/api/football/fixtures?date={tomorrow}")
        assert response.status_code == 200, f"Fixtures failed: {response.status_code}"
        data = response.json()
        assert "leagues" in data, "Response should contain 'leagues'"
        print(f"✓ GET /api/football/fixtures returns {len(data['leagues'])} leagues for tomorrow")


class TestHealthAndBasics:
    """Basic API health tests"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200, f"API root failed: {response.status_code}"
        data = response.json()
        assert "message" in data, "Root should return message"
        print(f"✓ API root returns: {data['message']}")
    
    def test_admin_login(self):
        """Test admin login with correct password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        assert response.status_code == 200, f"Admin login failed: {response.status_code}"
        data = response.json()
        assert "token" in data, "Admin login should return token"
        print("✓ Admin login with admin123 succeeds")
    
    def test_admin_login_wrong_password(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpass"})
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Admin login with wrong password returns 401")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

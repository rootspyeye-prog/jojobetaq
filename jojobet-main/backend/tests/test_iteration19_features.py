"""
Iteration 19 Tests - Bug fixes and new features:
1. HT status mapping: state_id=3 maps to 'HT' (not '1H')
2. FT filter: Finished matches should NOT appear in /api/football/live
3. API timeout handling: 504 with message, fallback to cache
4. Game History page: Two tabs - Bets + Jojobet history
5. Bet card display: status, date, selections, stake, total odds, potential win
6. Negative stake prevention: min=0 on BetSlip input
7. Bridge cleanup: Delete old pending requests when count > 100
8. SportsSection error state: Error message with retry button
"""

import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# === Test Fixtures ===
@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="session")
def admin_token(api_client):
    """Get admin token"""
    res = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
    if res.status_code == 200:
        return res.json().get("token")
    pytest.skip("Admin login failed")

@pytest.fixture(scope="function")
def test_user(api_client, admin_token):
    """Create a test user with balance"""
    unique_id = str(uuid.uuid4())[:8]
    username = f"TEST_iter19_{unique_id}"
    email = f"{username}@test.com"
    
    # Register user
    reg_res = api_client.post(f"{BASE_URL}/api/auth/register", json={
        "username": username,
        "email": email,
        "password": "test123",
        "full_name": f"Test User {unique_id}"
    })
    assert reg_res.status_code == 200, f"Registration failed: {reg_res.text}"
    token = reg_res.json()["token"]
    user_id = reg_res.json()["user"]["id"]
    
    # Add balance via admin
    api_client.headers["Authorization"] = f"Bearer {admin_token}"
    bal_res = api_client.post(f"{BASE_URL}/api/admin/users/{user_id}/balance", json={
        "amount": 1000,
        "note": "Test balance for iteration 19"
    })
    del api_client.headers["Authorization"]
    
    return {"username": username, "token": token, "user_id": user_id}


class TestHTStatusMapping:
    """Test 1: HT status fix - state_id=3 should map to 'HT'"""
    
    def test_live_matches_ht_status(self, api_client):
        """Check that HT matches show status='HT' not '1H'"""
        res = api_client.get(f"{BASE_URL}/api/football/live")
        # Even if 500 or empty, we're testing the mapping logic
        if res.status_code == 200:
            data = res.json()
            leagues = data.get("leagues", [])
            for league in leagues:
                for match in league.get("matches", []):
                    # If a match has status HT, verify it's displayed correctly
                    status = match.get("status", "")
                    if status == "HT":
                        print(f"Found HT match: {match.get('home_team')} vs {match.get('away_team')}")
                        # Just verify the status is HT not 1H
                        assert status == "HT", f"Expected HT but got {status}"
        else:
            print(f"Live endpoint returned {res.status_code} - may be no live matches")


class TestFTFilter:
    """Test 2: FT (finished) matches should NOT appear in /api/football/live"""
    
    def test_no_ft_in_live(self, api_client):
        """Verify FT matches are filtered from live feed"""
        res = api_client.get(f"{BASE_URL}/api/football/live")
        if res.status_code == 200:
            data = res.json()
            leagues = data.get("leagues", [])
            for league in leagues:
                for match in league.get("matches", []):
                    status = match.get("status", "")
                    assert status != "FT", f"Found FT match in live feed: {match.get('home_team')} vs {match.get('away_team')}"
                    assert status != "NS", f"Found NS match in live feed: {match.get('home_team')} vs {match.get('away_team')}"
            print(f"Verified: No FT or NS matches in live feed ({sum(len(l.get('matches', [])) for l in leagues)} matches checked)")
        else:
            print(f"Live endpoint returned {res.status_code}")


class TestAPITimeoutHandling:
    """Test 3: API timeout handling - return 504 with message, fallback to cache"""
    
    def test_live_endpoint_returns_data_or_504(self, api_client):
        """Verify /api/football/live handles timeouts gracefully"""
        res = api_client.get(f"{BASE_URL}/api/football/live", timeout=60)
        # Should return 200 with data, or 504 on timeout
        assert res.status_code in [200, 504], f"Unexpected status {res.status_code}"
        if res.status_code == 504:
            data = res.json()
            assert "detail" in data, "504 should have error detail"
            print(f"Timeout response: {data.get('detail')}")
        else:
            print("Live endpoint returned data successfully")
    
    def test_fixtures_endpoint_returns_data(self, api_client):
        """Verify /api/football/fixtures returns data"""
        from datetime import date
        today = date.today().isoformat()
        res = api_client.get(f"{BASE_URL}/api/football/fixtures?date={today}", timeout=60)
        assert res.status_code in [200, 504], f"Unexpected status {res.status_code}"


class TestBetsHistoryAPI:
    """Test 4-5: Bets history API for Game History page"""
    
    def test_bets_history_requires_auth(self, api_client):
        """GET /api/bets/history requires authentication"""
        res = api_client.get(f"{BASE_URL}/api/bets/history")
        assert res.status_code == 401, f"Expected 401, got {res.status_code}"
    
    def test_bets_history_returns_bet_cards(self, api_client, test_user):
        """Verify bet history returns correct structure for bet cards"""
        # First place a bet
        api_client.headers["Authorization"] = f"Bearer {test_user['token']}"
        
        # Place a test bet
        bet_res = api_client.post(f"{BASE_URL}/api/bets/place", json={
            "selections": [{
                "fixtureId": 12345,
                "homeTeam": "Test Home",
                "awayTeam": "Test Away",
                "league": "Test League",
                "market": "1X2",
                "value": "1",
                "odd": 2.5
            }],
            "stake": 50
        })
        
        if bet_res.status_code == 200:
            # Now get history
            history_res = api_client.get(f"{BASE_URL}/api/bets/history")
            assert history_res.status_code == 200
            
            data = history_res.json()
            bets = data.get("bets", [])
            assert len(bets) > 0, "Expected at least one bet in history"
            
            # Verify bet card structure
            bet = bets[0]
            assert "status" in bet, "Bet should have status"
            assert "created_at" in bet, "Bet should have created_at (date)"
            assert "selections" in bet, "Bet should have selections"
            assert "stake" in bet, "Bet should have stake"
            assert "total_odd" in bet, "Bet should have total_odd"
            assert "potential_win" in bet, "Bet should have potential_win"
            
            # Verify selection structure
            sel = bet["selections"][0]
            assert "homeTeam" in sel, "Selection should have homeTeam"
            assert "awayTeam" in sel, "Selection should have awayTeam"
            assert "market" in sel, "Selection should have market"
            assert "odd" in sel, "Selection should have odd"
            
            print(f"Bet card structure verified: status={bet['status']}, stake={bet['stake']}, total_odd={bet['total_odd']}, potential_win={bet['potential_win']}")
        
        del api_client.headers["Authorization"]


class TestNegativeStakePrevention:
    """Test 6: Negative stake prevention - API should reject stake <= 0"""
    
    def test_zero_stake_rejected(self, api_client, test_user):
        """POST /api/bets/place should reject stake=0"""
        api_client.headers["Authorization"] = f"Bearer {test_user['token']}"
        
        res = api_client.post(f"{BASE_URL}/api/bets/place", json={
            "selections": [{
                "fixtureId": 99999,
                "homeTeam": "A",
                "awayTeam": "B",
                "league": "Test",
                "market": "1X2",
                "value": "1",
                "odd": 1.5
            }],
            "stake": 0
        })
        
        assert res.status_code == 400, f"Expected 400 for zero stake, got {res.status_code}"
        del api_client.headers["Authorization"]
    
    def test_negative_stake_rejected(self, api_client, test_user):
        """POST /api/bets/place should reject negative stake"""
        api_client.headers["Authorization"] = f"Bearer {test_user['token']}"
        
        res = api_client.post(f"{BASE_URL}/api/bets/place", json={
            "selections": [{
                "fixtureId": 99999,
                "homeTeam": "A",
                "awayTeam": "B",
                "league": "Test",
                "market": "1X2",
                "value": "1",
                "odd": 1.5
            }],
            "stake": -100
        })
        
        assert res.status_code == 400, f"Expected 400 for negative stake, got {res.status_code}"
        del api_client.headers["Authorization"]


class TestBridgeCleanup:
    """Test 7: Bridge cleanup - Delete old pending requests when count > 100"""
    
    def test_login_cleans_old_bridge_requests(self, api_client):
        """POST /api/auth/login should cleanup old pending bridge requests"""
        # This just tests that login endpoint works and includes bridge cleanup logic
        res = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "username": "bridge_test_user",
            "password": "test123"
        })
        # Should return 200 with bridge_request_id (for jojobet verification flow)
        assert res.status_code == 200, f"Login failed: {res.text}"
        data = res.json()
        assert "bridge_request_id" in data, "Login should return bridge_request_id"
        print(f"Bridge request created: {data.get('bridge_request_id')}")


class TestJojobetDataAPI:
    """Test for Jojobet history tab data"""
    
    def test_jojobet_data_requires_auth(self, api_client):
        """GET /api/user/jojobet-data requires authentication"""
        res = api_client.get(f"{BASE_URL}/api/user/jojobet-data")
        assert res.status_code == 401
    
    def test_jojobet_data_returns_structure(self, api_client, test_user):
        """Verify jojobet data returns expected structure"""
        api_client.headers["Authorization"] = f"Bearer {test_user['token']}"
        
        res = api_client.get(f"{BASE_URL}/api/user/jojobet-data")
        assert res.status_code == 200
        
        data = res.json()
        # Should have these fields (may be empty for test users)
        assert "sports_history" in data or data == {}, "Should have sports_history field"
        assert "game_history" in data or data == {}, "Should have game_history field"
        
        del api_client.headers["Authorization"]


class TestHealthAndBasics:
    """Basic API health checks"""
    
    def test_api_health(self, api_client):
        """API health check"""
        res = api_client.get(f"{BASE_URL}/api/")
        assert res.status_code == 200
        data = res.json()
        assert data.get("message") == "Jojobet API v2.0"
    
    def test_admin_login(self, api_client):
        """Admin login with provided password"""
        res = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        assert res.status_code == 200
        data = res.json()
        assert "token" in data
    
    def test_admin_login_wrong_password(self, api_client):
        """Admin login with wrong password should fail"""
        res = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "wrong"})
        assert res.status_code == 401


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])

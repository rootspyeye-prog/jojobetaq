# Jojobet Clone - PRD

## Problem Statement
Jojobet (jojobet1142.com) spor bahis sitesinin klonu. Bridge sistemi ile kimlik dogrulama, canli spor verisi (Sportmonks V3 API), bahis kuponu ve admin paneli iceren full-stack uygulama.

## Core Architecture
- **Frontend**: React (CRA) - Port 3000
- **Backend**: FastAPI (Python) - Port 8001
- **Database**: MongoDB
- **External API**: Sportmonks V3 Football API
- **Bridge**: Playwright-based scraper (jojobet_bridge.py)

## Key Features

### Completed
- [x] Bridge Authentication (Jojobet credentials login with fast balance fetch)
- [x] User Registration & Login
- [x] Admin Panel (user management, payment methods, transactions)
- [x] Live Sports Section (Sportmonks API, country/time filters, league sorting)
- [x] Odds Display (1X2, Over/Under 2.5, Both Teams to Score)
- [x] Bet Slip (Kupon) - selection, total odds calculation
- [x] **Place Bet (Bahis Yap)** - POST /api/bets/place (balance check, deduction, recording)
- [x] **Bet History** - GET /api/bets/history
- [x] **Mobile Responsive Sports Section** (SportsSection.css)
- [x] **Mobile Responsive Bet Slip** (BetSlip.css)
- [x] Balance update after bet placement (custom event dispatch)
- [x] Sports History page (mobile responsive)
- [x] Game History page (two tabs: Bahis Kuponlarim + Jojobet Gecmisi)
- [x] Account Summary page
- [x] Wallet (deposit/withdraw)
- [x] Live Support Chat (WebSocket)
- [x] Payment Methods CRUD (admin)
- [x] Transaction approval/rejection (admin)
- [x] Jojobet Data scraping & display
- [x] **Receipt Upload System** - mandatory receipt for deposits (.pdf, .png, .jpeg, max 5MB)
- [x] **Telegram Integration** - notifications with user/amount/receipt details
- [x] **Admin Telegram Settings** - Bot Token, Chat ID, enabled toggle, test send
- [x] **Admin Receipt Download** - Yatirimlar tab shows receipt download button
- [x] **Object Storage** - receipts stored via Emergent Object Storage API
- [x] **Double Deposit Fix** - single TX created per deposit, receipt updates existing TX
- [x] **Game/Sport Redirect** - non-football sports and casino games redirect to /cuzdan
- [x] **License System** - create/manage licenses with keys, duration, max users, site on/off
- [x] **Sub-Admin Management** - create sub-admins with permissions, panel paths
- [x] **Sub-Admin Panel** - separate panel at /panel/{path} with permission-based tabs

### P1 - Upcoming
- [ ] Bet History Page (dedicated UI page for users)
- [ ] Live Support Chat stability improvements
- [ ] Custom Themed Deposit Pages
- [ ] Sub-Admin Panel: Implement Payments and Logs tabs (currently placeholder)

### P2 - Future/Backlog
- [ ] Admin Password Change UI
- [ ] Withdrawal Forms
- [ ] Bet settlement (auto-resolve bets based on match results)
- [ ] Push notifications for bet results

## API Endpoints
- POST /api/bets/place - Place a bet (auth required)
- GET /api/bets/history - Get user bet history (auth required)
- GET /api/football/live - Live matches
- GET /api/football/fixtures?date=YYYY-MM-DD - Fixtures by date

## DB Schema
- **users**: { id, username, email, password, balance, register_source, ... }
- **bets**: { id, user_id, username, selections[], stake, total_odd, potential_win, status, created_at }
- **transactions**: { id, user_id, type, amount, balance_after, note, created_at }
- **bridge_requests**: { id, username, status, balance, token, ... }
- **jojobet_data**: { user_id, sports_history, game_history, payment_history, account_summary }

## Credentials
- Admin Panel: /admin, password: admin123
- Jojobet Test: K.Adi: unalkemal641, Sifre: Straw3112!
- Sportmonks API Key: In /app/backend/.env

## Latest Changes (Feb 28, 2026)
1. Fixed CSS rendering - moved inline styles to separate .css files
2. Implemented mobile responsive SportsSection (768px/420px breakpoints)
3. Implemented mobile responsive BetSlip (480px breakpoint)
4. Added POST /api/bets/place endpoint with validation
5. Added GET /api/bets/history endpoint
6. Connected BetSlip UI to backend API
7. Added balance update event system
8. Fixed match minute display - using periods data instead of length field
9. Fixed HT status mapping - state_id=3 now correctly maps to "HT"
10. Filtered FT matches from live feed
11. Added API timeout handling with cache fallback and 504 response
12. Redesigned Game History page with two tabs (Bahis Kuponlarim + Jojobet Gecmisi)
13. Added negative stake prevention (min=0 + JS validation)
15. Added receipt upload system (Object Storage + .pdf/.png/.jpeg validation + 5MB limit)
16. Integrated Telegram Bot API for deposit notifications (text + file)
17. Admin Settings: Telegram Bot Token, Chat ID, enabled toggle, test send
18. Admin Yatirimlar: receipt download button for transactions with receipts
19. Wallet DepositDone: mandatory receipt upload with warning message
20. Sub-Admin Panel completely rebuilt with modern CSS (dark theme, sidebar nav, stat cards, tables)
21. Sub-Admin Live Support Chat integrated via WebSocket (admin chat endpoint authorized for sub_admin type)
22. Sub-Admin Panel verification completed - login, users, deposits, support all working
23. Bet success overlay animation - green checkmark, match details, potential win, auto-dismiss after 3.5s

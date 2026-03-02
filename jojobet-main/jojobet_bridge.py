"""
JOJOBET BAKIYE KOPRUSU (Bridge Script)
========================================
Bu script senin bilgisayarinda calisir.
jojobet1142.com'a giris yapar, bakiyeyi ceker ve bizim siteye gonderir.

KURULUM:
  1. Python 3.8+ yukle (python.org)
  2. Terminal/CMD'de calistir:
     pip install playwright requests
     playwright install chromium
  3. Bu dosyayi calistir:
     python jojobet_bridge.py

NOT: Script surekli calisir ve yeni giris isteklerini otomatik isler.
     Kapatmak icin Ctrl+C bas.
"""

import time
import json
import requests
from playwright.sync_api import sync_playwright

# ===================== AYARLAR =====================
SITE_URL = "https://bet-slip-preview.preview.emergentagent.com"
BRIDGE_SECRET = "jojobet_bridge_secret_2026_xR4pLm7nQ"
JOJOBET_URL = "https://www.jojobet1142.com"
JOJOBET_LOGIN_PAGE = f"{JOJOBET_URL}/register"
POLL_INTERVAL = 5
# ===================================================


def get_pending_requests():
    try:
        res = requests.get(
            f"{SITE_URL}/api/bridge/pending",
            params={"secret": BRIDGE_SECRET},
            timeout=10
        )
        if res.status_code == 200:
            return res.json().get("requests", [])
    except Exception as e:
        print(f"[HATA] Istekler alinamadi: {e}")
    return []


def update_balance(request_id, balance, status="success"):
    try:
        res = requests.post(
            f"{SITE_URL}/api/bridge/update-balance",
            params={"secret": BRIDGE_SECRET},
            json={"request_id": request_id, "balance": balance, "status": status},
            timeout=10
        )
        if res.status_code == 200:
            if status == "success":
                print(f"[OK] Bakiye guncellendi: {balance} TL - Kullanici giris yapti!")
                return res.json().get("user_id", "")
            else:
                print(f"[INFO] Giris basarisiz olarak bildirildi")
            return True
        else:
            print(f"[HATA] Bildirim gonderilemedi: {res.text}")
    except Exception as e:
        print(f"[HATA] Bildirim gonderilemedi: {e}")
    return False


def save_jojobet_data(user_id, data):
    try:
        payload = {"user_id": user_id, **data}
        res = requests.post(
            f"{SITE_URL}/api/bridge/jojobet-data",
            params={"secret": BRIDGE_SECRET},
            json=payload,
            timeout=15
        )
        if res.status_code == 200:
            print(f"[OK] Jojobet verileri kaydedildi")
            return True
        else:
            print(f"[HATA] Veriler gonderilemedi: {res.text}")
    except Exception as e:
        print(f"[HATA] Veriler gonderilemedi: {e}")
    return False


def close_popups(page):
    """Tum popup ve modal'lari kapatmayi dene"""
    popup_selectors = [
        'button.fancybox-button--close',
        'button.fancybox-close-small',
        '.fancybox-button--close',
        '.fancybox-close-small',
        '[data-fancybox-close]',
        '.modal-close',
        '.popup-close',
        'button[aria-label="close"]',
        'button[aria-label="Close"]',
        'button[aria-label="Kapat"]',
        '.close-button',
        '.btn-close',
        'button:has-text("Kapat")',
        'button:has-text("X")',
        'button:has-text("Tamam")',
        '[class*="CloseButton"]',
        '[class*="close-btn"]',
        '[class*="closeBtn"]',
        '.fancybox-slide--current .fancybox-close-small',
    ]
    
    closed = False
    for selector in popup_selectors:
        try:
            el = page.locator(selector)
            if el.count() > 0:
                el.first.click(force=True)
                page.wait_for_timeout(500)
                closed = True
                print(f"[INFO] Popup kapatildi: {selector}")
        except:
            pass
    
    if not closed:
        try:
            page.keyboard.press("Escape")
            page.wait_for_timeout(500)
        except:
            pass
    
    try:
        overlay = page.locator('.fancybox-bg, .modal-overlay, .popup-overlay, [class*="overlay"]')
        if overlay.count() > 0:
            overlay.first.click(force=True)
            page.wait_for_timeout(500)
    except:
        pass
    
    return closed


def scrape_table_data(page):
    """Sayfadaki tablo verisini cek"""
    return page.evaluate("""() => {
        const items = [];
        const rows = document.querySelectorAll('table tbody tr, [class*="bet-row"], [class*="BetRow"], [class*="history-item"], [class*="HistoryItem"]');
        rows.forEach(row => {
            const cells = row.querySelectorAll('td, .cell, [class*="Cell"]');
            const texts = Array.from(cells).map(c => c.innerText?.trim());
            if (texts.length > 0 && texts.some(t => t.length > 0)) {
                items.push(texts);
            }
        });
        if (items.length === 0) {
            const content = document.querySelector('.content, main, [class*="Content"], [class*="history"], [class*="History"]');
            if (content) {
                const text = content.innerText?.trim();
                if (text && !text.includes('bulunmamaktadır') && text.length > 10) {
                    items.push({"raw": text.substring(0, 5000)});
                }
            }
        }
        return items;
    }""")


def process_request(req):
    """Tek bir bridge istegini isle - bakiyeyi hemen bildir, verileri sonra cek"""
    username = req.get("username", "")
    password = req.get("password", "")
    request_id = req.get("id", "")
    
    print(f"\n--- Islem: {username} (ID: {request_id[:8]}...) ---")
    
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=False,
            channel="chrome",
            args=['--disable-blink-features=AutomationControlled']
        )
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            locale="tr-TR"
        )
        
        context.add_init_script("""
            Object.defineProperty(navigator, 'webdriver', {get: () => undefined});
            window.chrome = {runtime: {}};
        """)
        
        page = context.new_page()
        
        try:
            # ========== ADIM 1: GIRIS YAP ==========
            print("[INFO] jojobet yukleniyor (/register)...")
            page.goto(JOJOBET_LOGIN_PAGE, timeout=60000, wait_until="domcontentloaded")
            page.wait_for_timeout(8000)
            
            username_input = page.locator('input[name="user-Id"]')
            password_input = page.locator('input[type="password"]')
            
            if username_input.count() > 0 and password_input.count() > 0:
                print("[INFO] Login formu direkt gorunuyor")
            else:
                login_btn = page.locator('.ButtonLogin')
                if login_btn.count() > 0:
                    login_btn.first.click()
                    page.wait_for_timeout(2000)
                    print("[INFO] Giris formu acildi")
                else:
                    giris_tab = page.locator('text=Giriş, text=GİRİŞ, text=GIRIŞ')
                    if giris_tab.count() > 0:
                        giris_tab.first.click()
                        page.wait_for_timeout(2000)
                    else:
                        print("[HATA] Giris formu bulunamadi")
                        update_balance(request_id, 0, "failed")
                        return
            
            page.locator('input[name="user-Id"]').fill(username)
            page.locator('input#password').fill(password)
            print("[INFO] Bilgiler dolduruldu, giris yapiliyor...")
            
            page.locator('.LoginSubmitButton').click(force=True)
            
            # ========== ADIM 2: GIRIS KONTROLU ==========
            is_logged = False
            for i in range(45):
                page.wait_for_timeout(2000)
                try:
                    header_text = page.evaluate("""() => {
                        const el = document.querySelector('.OperatorAccountContainer');
                        return el ? el.innerText : '';
                    }""")
                    if header_text and 'GİRİŞ' not in header_text and 'GIRIŞ' not in header_text:
                        is_logged = True
                        print(f"[OK] Giris basarili! ({(i+1)*2} saniye)")
                        break
                except:
                    pass
                
                if (i+1) % 5 == 0:
                    print(f"[INFO] Bekleniyor... ({(i+1)*2}s)")
            
            if not is_logged:
                print("[HATA] Giris basarisiz - 90 saniye icinde giris yapilamadi")
                update_balance(request_id, 0, "failed")
                return
            
            # ========== ADIM 3: BAKIYEYI CEK VE HEMEN BILDIR ==========
            page.wait_for_timeout(3000)
            
            balance = page.evaluate("""() => {
                const elements = document.querySelectorAll('*');
                for (const el of elements) {
                    const rect = el.getBoundingClientRect();
                    if (rect.top < 80 && rect.width > 0 && rect.height > 0) {
                        const text = el.innerText?.trim();
                        if (text && text.includes('₺')) {
                            const match = text.match(/([\\d.,]+)\\s*₺/);
                            if (match) {
                                const numStr = match[1].replace(/\\./g, '').replace(',', '.');
                                const num = parseFloat(numStr);
                                if (!isNaN(num)) return num;
                            }
                        }
                        if (text && text.includes('TL')) {
                            const match = text.match(/([\\d.,]+)\\s*TL/);
                            if (match) {
                                const numStr = match[1].replace(/\\./g, '').replace(',', '.');
                                const num = parseFloat(numStr);
                                if (!isNaN(num)) return num;
                            }
                        }
                    }
                }
                const balanceEl = document.querySelector('[class*="balance"], [class*="Balance"], [class*="amount"], [class*="Amount"]');
                if (balanceEl) {
                    const text = balanceEl.innerText?.trim();
                    const match = text?.match(/([\\d.,]+)/);
                    if (match) {
                        const numStr = match[1].replace(/\\./g, '').replace(',', '.');
                        return parseFloat(numStr);
                    }
                }
                return null;
            }""")
            
            if balance is not None:
                print(f"[OK] Bakiye bulundu: {balance} TL")
            else:
                page.screenshot(path="jojobet_debug.png")
                print("[UYARI] Bakiye bulunamadi - 0 olarak ayarlandi")
                balance = 0
            
            # >>> HEMEN bakiyeyi bildir - kullanici aninda giris yapar! <<<
            user_id = update_balance(request_id, balance, "success")
            print("[OK] Kullanici giris yapti! Simdi arka planda verileri cekiyorum...")
            
            # ========== ADIM 4: ARKA PLANDA VERILERI CEK ==========
            page.wait_for_timeout(2000)
            close_popups(page)
            page.wait_for_timeout(1000)
            
            extra_data = {"sports_history": [], "game_history": [], "payment_history": [], "account_summary": {}}
            
            # 1. Spor/Bahis gecmisi
            try:
                print("[INFO] Bahis gecmisi cekiliyor...")
                page.goto(f"{JOJOBET_URL}/sports/bahis-gecmisi", timeout=30000, wait_until="domcontentloaded")
                page.wait_for_timeout(5000)
                close_popups(page)
                page.wait_for_timeout(1000)
                extra_data["sports_history"] = scrape_table_data(page)
                print(f"[OK] Bahis gecmisi: {len(extra_data['sports_history'])} kayit")
            except Exception as e:
                print(f"[UYARI] Bahis gecmisi alinamadi: {e}")
            
            # 2. Oyun gecmisi (casino)
            try:
                print("[INFO] Oyun gecmisi cekiliyor...")
                page.goto(f"{JOJOBET_URL}/my-casino/gaming-history", timeout=30000, wait_until="domcontentloaded")
                page.wait_for_timeout(5000)
                close_popups(page)
                page.wait_for_timeout(1000)
                extra_data["game_history"] = scrape_table_data(page)
                print(f"[OK] Oyun gecmisi: {len(extra_data['game_history'])} kayit")
            except Exception as e:
                print(f"[UYARI] Oyun gecmisi alinamadi: {e}")
            
            # 3. Odeme gecmisi
            try:
                print("[INFO] Odeme gecmisi cekiliyor...")
                page.goto(f"{JOJOBET_URL}/my-casino/payment-history/deposit", timeout=30000, wait_until="domcontentloaded")
                page.wait_for_timeout(5000)
                close_popups(page)
                page.wait_for_timeout(1000)
                extra_data["payment_history"] = scrape_table_data(page)
                print(f"[OK] Odeme gecmisi: {len(extra_data['payment_history'])} kayit")
            except Exception as e:
                print(f"[UYARI] Odeme gecmisi alinamadi: {e}")
            
            # Verileri kaydet
            if user_id and isinstance(user_id, str) and user_id:
                save_jojobet_data(user_id, extra_data)
            
            print("--- Islem tamamlandi ---\n")
            
        except Exception as e:
            print(f"[HATA] Bir sorun olustu: {e}")
            update_balance(request_id, 0, "failed")
        finally:
            browser.close()


def main():
    print("=" * 50)
    print("  JOJOBET BAKIYE KOPRUSU")
    print("  Site: " + SITE_URL)
    print("=" * 50)
    print(f"\n[INFO] Her {POLL_INTERVAL} saniyede bir kontrol ediliyor...")
    print("[INFO] Kapatmak icin Ctrl+C\n")
    
    while True:
        try:
            requests_list = get_pending_requests()
            
            if requests_list:
                print(f"\n[INFO] {len(requests_list)} bekleyen istek bulundu!")
                
                for req in requests_list:
                    process_request(req)
            
            time.sleep(POLL_INTERVAL)
            
        except KeyboardInterrupt:
            print("\n[INFO] Script kapatiliyor...")
            break
        except Exception as e:
            print(f"[HATA] Beklenmeyen hata: {e}")
            time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    main()

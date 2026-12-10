"""Authentication, Registration, and Password Reset Page Objects."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from automation.pages.base_page import BasePage


class AuthPage(BasePage):
    EMAIL_INPUT = (By.CSS_SELECTOR, "input[type='email']")
    PASSWORD_INPUT = (By.CSS_SELECTOR, "input[type='password']")
    SUBMIT_BUTTON = (By.CSS_SELECTOR, "button[type='submit']")

    def open_login(self) -> str:
        return self.open_route("login")

    def open_register(self) -> str:
        return self.open_route("register")

    def fill_login(self, email: str, password: str) -> bool:
        emails = self.driver.find_elements(*self.EMAIL_INPUT)
        passwords = self.driver.find_elements(*self.PASSWORD_INPUT)
        if not emails or not passwords:
            return False
        emails[0].clear()
        emails[0].send_keys(email)
        passwords[0].clear()
        passwords[0].send_keys(password)
        return True

    def toggle_forgot_password(self) -> bool:
        for btn in self.driver.find_elements(By.TAG_NAME, "button"):
            if "forgot password" in (btn.text or "").lower():
                btn.click()
                return True
        return False

    def submit_form(self) -> bool:
        btns = self.driver.find_elements(*self.SUBMIT_BUTTON)
        if not btns:
            return False
        btns[0].click()
        return True

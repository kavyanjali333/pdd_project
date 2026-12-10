"""Countries, Visa Details, Comparison, Eligibility, Chatbot, Contact, and Dashboard Page Objects."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from automation.pages.base_page import BasePage


class VisaPortalPages(BasePage):
    def open_countries(self) -> str:
        return self.open_route("countries")

    def open_compare(self) -> str:
        return self.open_route("compare")

    def open_eligibility(self) -> str:
        return self.open_route("eligibility")

    def open_assistant(self) -> str:
        return self.open_route("assistant")

    def open_contact(self) -> str:
        return self.open_route("contact")

    def open_faqs(self) -> str:
        return self.open_route("faqs")

    def open_how_it_works(self) -> str:
        return self.open_route("how-it-works")

    def open_about(self) -> str:
        return self.open_route("about")

    def open_visa_categories(self) -> str:
        return self.open_route("visa-categories")

    def open_protected_route(self, route: str) -> str:
        return self.open_route(route)

    def submit_contact_form(self, name: str, email: str, subject: str, message: str) -> bool:
        inputs = self.driver.find_elements(By.CSS_SELECTOR, "form input")
        textareas = self.driver.find_elements(By.CSS_SELECTOR, "form textarea")
        buttons = self.driver.find_elements(By.CSS_SELECTOR, "form button[type='submit']")
        if len(inputs) < 3 or not textareas or not buttons:
            return False
        inputs[0].clear()
        inputs[0].send_keys(name)
        inputs[1].clear()
        inputs[1].send_keys(email)
        inputs[2].clear()
        inputs[2].send_keys(subject)
        textareas[0].clear()
        textareas[0].send_keys(message)
        buttons[0].click()
        return True

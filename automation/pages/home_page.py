"""Home, Navigation, and Public Marketing Page Objects."""

from __future__ import annotations

from selenium.webdriver.common.by import By

from automation.pages.base_page import BasePage


class HomePage(BasePage):
    HEADER = (By.TAG_NAME, "header")
    FOOTER = (By.TAG_NAME, "footer")
    SEARCH_INPUT = (By.CSS_SELECTOR, "input[type='search'], input[placeholder*='Search'], input[placeholder*='country' i]")
    NAV_LINKS = (By.CSS_SELECTOR, "header nav a")

    def open_home(self) -> str:
        return self.open_route("")

    def nav_link_texts(self) -> list[str]:
        return [el.text.strip() for el in self.driver.find_elements(*self.NAV_LINKS) if el.text.strip()]

    def has_header_and_footer(self) -> bool:
        return bool(self.driver.find_elements(*self.HEADER)) and bool(self.driver.find_elements(*self.FOOTER))

    def search_destination(self, query: str) -> bool:
        inputs = self.driver.find_elements(*self.SEARCH_INPUT)
        if not inputs:
            return False
        inputs[0].clear()
        inputs[0].send_keys(query)
        return True

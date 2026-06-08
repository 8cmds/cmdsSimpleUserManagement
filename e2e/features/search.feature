Feature: Search and Dashboard Statistics

  Background:
    Given I am on the login page
    When I fill in the login form with valid admin credentials
    And I click the Login button
    Then I should see the dashboard

  # ── Positive scenarios ──────────────────────────────────────────────────────

  Scenario: The statistics bar is visible and shows user counts
    Then the statistics bar should be visible
    And the total user count should be at least 1

  Scenario: Searching by username filters the user list
    Given there is a test user in the system
    When I search for the test user's username
    Then the test user should appear in the user list
    And the statistics bar should show exactly 1 user

  Scenario: Searching by partial email finds matching users
    Given there is a test user with email "findme@search.com" in the system
    When I search for "findme@search.com"
    Then the test user should appear in the user list

  Scenario: Searching by first name finds matching users
    Given there is a test user with first name "Zephyrus" in the system
    When I search for "Zephyrus"
    Then the test user should appear in the user list

  Scenario: Clearing the search field restores the full user list
    Given there is a test user in the system
    When I search for the test user's username
    And the statistics bar should show exactly 1 user
    When I clear the search field
    Then the statistics bar should show more than 1 user

  # ── Negative scenarios ──────────────────────────────────────────────────────

  Scenario: Searching for a non-existent term shows the empty state message
    When I search for "zzznosuchwwwuserxxx"
    Then I should see the text "No users found"
    And the statistics bar should not be visible

Feature: Toggle User Active Status

  Background:
    Given I am on the login page
    When I fill in the login form with valid admin credentials
    And I click the Login button
    Then I should see the dashboard

  # ── Positive scenarios ──────────────────────────────────────────────────────

  Scenario: Deactivating an active user changes their status to Inactive
    Given there is an active test user in the system
    When I click the Deactivate button for the test user
    Then the confirmation dialog should be visible
    When I confirm the action
    Then I should see the success toast "deactivated"
    And the test user should show the status badge "Inactive"

  Scenario: Activating an inactive user changes their status to Active
    Given there is an inactive test user in the system
    When I click the Activate button for the test user
    Then the confirmation dialog should be visible
    When I confirm the action
    Then I should see the success toast "activated"
    And the test user should show the status badge "Active"

  # ── Negative scenarios ──────────────────────────────────────────────────────

  Scenario: The Deactivate button for the admin's own account is disabled
    Then the Deactivate button for "admin" should be disabled

  Scenario: A deactivated user is blocked from logging in
    Given there is an active test user with password "TestPass123!" in the system
    When I click the Deactivate button for the test user
    And I confirm the action
    And I click the Logout button
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the login error "Account is inactive"
    And I should still be on the login page

Feature: Delete User

  Background:
    Given I am on the login page
    When I fill in the login form with valid admin credentials
    And I click the Login button
    Then I should see the dashboard

  # ── Positive scenarios ──────────────────────────────────────────────────────

  Scenario: Successfully delete a user after confirming the dialog
    Given there is a test user in the system
    When I click the Delete button for the test user
    Then the confirmation dialog should be visible
    When I confirm the action
    Then I should see the success toast "deleted"
    And the test user should not appear in the user list

  # ── Negative scenarios ──────────────────────────────────────────────────────

  Scenario: Cancelling the delete dialog leaves the user unchanged
    Given there is a test user in the system
    When I click the Delete button for the test user
    Then the confirmation dialog should be visible
    When I cancel the action
    Then the test user should still appear in the user list

  Scenario: The Delete button for the admin's own account is disabled
    Then the Delete button for "admin" should be disabled

  Scenario: An admin account cannot be deleted via the API
    When I send a DELETE API request for my own account
    Then the API response status should be 403

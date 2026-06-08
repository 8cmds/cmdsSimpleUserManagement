Feature: Authorization and Access Control

  # ── Non-admin UI restrictions ────────────────────────────────────────────────

  Scenario: Non-admin user does not see the Add User button
    Given there is an active non-admin user with password "Pass123!" in the system
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the dashboard
    And the Add User button should not be visible

  Scenario: Non-admin user does not see action buttons in the user table
    Given there is an active non-admin user with password "Pass123!" in the system
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the dashboard
    And the user table should not contain any action buttons

  # ── Non-admin API restrictions ───────────────────────────────────────────────

  Scenario: Non-admin user cannot create a user via the REST API
    Given there is an active non-admin user with password "Pass123!" in the system
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the dashboard
    When I send a POST API request to create a new user
    Then the API response status should be 403

  Scenario: Non-admin user cannot delete a user via the REST API
    Given there is an active non-admin user with password "Pass123!" in the system
    And there is also a test user in the system
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the dashboard
    When I send a DELETE API request for the test user
    Then the API response status should be 403

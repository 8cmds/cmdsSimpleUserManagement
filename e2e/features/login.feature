Feature: Login

  # ── Positive scenarios ──────────────────────────────────────────────────────

  Scenario: Successful login as administrator
    Given I am on the login page
    When I fill in the login form with valid admin credentials
    And I click the Login button
    Then I should see the dashboard
    And the header should display "admin"

  Scenario: Successful login as a regular user
    Given there is an active user with password "Pass123!" in the system
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the dashboard

  Scenario: An already authenticated user navigating to the login page is redirected
    Given I am logged in as admin
    When I navigate to "/login"
    Then I should see the dashboard

  # ── Negative scenarios ──────────────────────────────────────────────────────

  Scenario: Login with an incorrect password is rejected
    Given I am on the login page
    When I enter "admin" in the username field
    And I enter "WrongPassword!" in the password field
    And I click the Login button
    Then I should see the login error "Invalid credentials"
    And I should still be on the login page

  Scenario: Login with a non-existent username is rejected
    Given I am on the login page
    When I enter "zzz_nobody_xyz" in the username field
    And I enter "Pass123!" in the password field
    And I click the Login button
    Then I should see the login error "Invalid credentials"
    And I should still be on the login page

  Scenario: Login with a deactivated account is blocked
    Given there is an inactive user with password "Pass123!" in the system
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the login error "Account is inactive"
    And I should still be on the login page

  Scenario: Submitting the form with an empty username shows a validation error
    Given I am on the login page
    When I enter "Admin123!" in the password field
    And I click the Login button
    Then the username validation error should be visible
    And I should still be on the login page

  Scenario: Submitting the form with an empty password shows a validation error
    Given I am on the login page
    When I enter "admin" in the username field
    And I click the Login button
    Then the password validation error should be visible
    And I should still be on the login page

  Scenario: Submitting the form with both fields empty shows both validation errors
    Given I am on the login page
    When I click the Login button
    Then the username validation error should be visible
    And the password validation error should be visible

  Scenario: Accessing the dashboard without a session redirects to the login page
    When I navigate to "/dashboard"
    Then I should be on the login page

  Scenario: Accessing a profile page without a session redirects to the login page
    When I navigate to "/profile/1"
    Then I should be on the login page

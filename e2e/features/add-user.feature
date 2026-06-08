Feature: Add User

  Background:
    Given I am on the login page
    When I fill in the login form with valid admin credentials
    And I click the Login button
    Then I should see the dashboard
    When I click the Add User button
    Then I should see the Add User form

  # ── Positive scenarios ──────────────────────────────────────────────────────

  Scenario: Successfully add a user with required fields only
    When I fill in the required user fields
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User added"
    And the test user should appear in the user list

  Scenario: Successfully add a user with all optional fields
    When I fill in the required user fields
    And I fill in the email field with a unique test email
    And I fill in the first name field with "John"
    And I fill in the last name field with "Doe"
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User added"
    And the test user should appear in the user list

  Scenario: Successfully add an active user
    When I fill in the required user fields
    And I check the Is Active checkbox
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User added"
    And the test user should appear in the user list with status "Active"

  Scenario: Successfully add an administrator user
    When I fill in the required user fields
    And I check the Is Active checkbox
    And I check the Is Admin checkbox
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User added"
    And the test user should appear in the user list with role "Admin"

  Scenario: Cancelling the Add User form does not create a user
    When I click the Cancel button in the form
    Then the user form should close

  # ── Negative scenarios ──────────────────────────────────────────────────────

  Scenario: Adding a user with a duplicate username shows an error
    When I fill in the username field in the form with "admin"
    And I fill in the password field in the form with "Pass123!"
    And I click the Submit button
    Then I should see the form error "Username is already taken"
    And the user form should remain open

  Scenario: Adding a user with an invalid email format shows an error
    When I fill in the required user fields
    And I fill in the email field with "this-is-not-an-email"
    And I click the Submit button
    Then I should see the email field error "Invalid email format"
    And the user form should remain open

  Scenario: Adding a user with a password shorter than 6 characters shows an error
    When I fill in the username field in the form with a unique test username
    And I fill in the password field in the form with "123"
    And I click the Submit button
    Then I should see the password field error "at least 6 characters"
    And the user form should remain open

  Scenario: Adding a user with a username shorter than 3 characters shows an error
    When I fill in the username field in the form with "ab"
    And I fill in the password field in the form with "Pass123!"
    And I click the Submit button
    Then I should see the username field error "3–30 characters"
    And the user form should remain open

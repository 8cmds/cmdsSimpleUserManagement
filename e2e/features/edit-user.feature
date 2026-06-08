Feature: Edit User

  Background:
    Given I am on the login page
    When I fill in the login form with valid admin credentials
    And I click the Login button
    Then I should see the dashboard
    And there is a test user in the system

  # ── Positive scenarios ──────────────────────────────────────────────────────

  Scenario: Successfully update a user's email address
    When I click the Edit button for the test user
    Then I should see the Edit User form
    When I fill in the email field with "updated@example.com"
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User updated"
    And the email "updated@example.com" should be visible in the test user's row

  Scenario: Successfully rename a user
    When I click the Edit button for the test user
    Then I should see the Edit User form
    When I clear and fill in the username field with a new unique username
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User updated"
    And the renamed user should appear in the user list

  Scenario: Successfully update a user's first and last name
    When I click the Edit button for the test user
    Then I should see the Edit User form
    When I fill in the first name field with "Alice"
    And I fill in the last name field with "Smith"
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User updated"

  Scenario: Successfully update a user's password
    When I click the Edit button for the test user
    Then I should see the Edit User form
    When I fill in the password field with "NewPassword456!"
    And I click the Submit button
    Then the user form should close
    And I should see the success toast "User updated"

  Scenario: Cancelling the Edit User form discards changes
    When I click the Edit button for the test user
    Then I should see the Edit User form
    When I click the Cancel button in the form
    Then the user form should close

  # ── Negative scenarios ──────────────────────────────────────────────────────

  Scenario: Editing a user to use an already taken username shows an error
    Given there is a second test user in the system
    When I click the Edit button for the test user
    Then I should see the Edit User form
    When I clear and fill in the username field with the second test user's username
    And I click the Submit button
    Then I should see the form error "Username is already taken"
    And the user form should remain open

  Scenario: Editing a user to use an invalid email address shows an error
    When I click the Edit button for the test user
    Then I should see the Edit User form
    When I fill in the email field with "not-a-valid-email"
    And I click the Submit button
    Then I should see the email field error "Invalid email format"
    And the user form should remain open

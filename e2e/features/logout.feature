Feature: Logout

  Scenario: Administrator can log out and is redirected to the login page
    Given I am on the login page
    When I fill in the login form with valid admin credentials
    And I click the Login button
    Then I should see the dashboard
    When I click the Logout button
    Then I should be on the login page
    And the login page heading should be visible

  Scenario: Regular user can log out and is redirected to the login page
    Given there is an active user with password "Pass123!" in the system
    And I am on the login page
    When I fill in the login form with that user's credentials
    And I click the Login button
    Then I should see the dashboard
    When I click the Logout button
    Then I should be on the login page

  Scenario: After logging out the dashboard is no longer accessible
    Given I am logged in as admin
    When I click the Logout button
    Then I should be on the login page
    When I navigate to "/dashboard"
    Then I should be on the login page

Feature: Failed Login Attempts
  As a user
  I want to see appropriate error messages
  So that I can correct my login attempts

  Scenario: Login with invalid email format
    Given I am on the login page
    When I enter email "invalid-email"
    And I enter password "password123"
    And I click the login button
    Then I should see email validation error
    And I should remain on login page

  Scenario: Login with non-existent email
    Given I am on the login page
    When I enter email "nonexistent@example.com"
    And I enter password "password123"
    And I click the login button
    Then I should see authentication error
    And I should remain on login page

  Scenario: Login with wrong password
    Given I am on the login page
    When I enter email "test@example.com"
    And I enter password "wrongpassword"
    And I click the login button
    Then I should see authentication error
    And I should remain on login page

  Scenario: Login with empty password
    Given I am on the login page
    When I enter email "test@example.com"
    And I click the login button
    Then I should see password required error
    And I should remain on login page

  Scenario: Login with empty email and password
    Given I am on the login page
    When I click the login button
    Then I should see email required error
    And I should see password required error
    And I should remain on login page
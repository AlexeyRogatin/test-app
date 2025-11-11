Feature: Login Security
  As a system
  I should protect against security threats
  So that user accounts remain secure

  Scenario: Protection against brute force attacks
    Given I am on the login page
    When I attempt to login 5 times with wrong credentials
    Then I should see rate limiting message
    And I should be temporarily blocked

  Scenario: Secure error messages
    Given I am on the login page
    When I enter non-existent email "hacker@example.com"
    And I enter password "guess"
    And I click the login button
    Then I should see generic authentication error
    And I should not see "user not found" specific message

  Scenario: Password masking
    Given I am on the login page
    When I enter password "secret123"
    Then the password field should be masked
    And I should not see plain text password
Feature: User Session Management
  As a user
  I want to control my login session
  So that my account remains secure

  Scenario: Successful logout
    Given I am logged in as "test@example.com"
    When I click logout button
    Then I should be redirected to login page
    And I should see logout success message
    And I should not access protected pages

  Scenario: Session timeout
    Given I am logged in as "test@example.com"
    When I wait for session to expire
    Then I should be automatically logged out
    And I should see session expired message

  Scenario: Remember me functionality
    Given I am on the login page
    When I check "Remember me"
    And I login successfully
    And I close and reopen browser
    Then I should remain logged in

  Scenario: Access protected routes without login
    Given I am not logged in
    When I try to access dashboard
    Then I should be redirected to login page
    And I should see login required message
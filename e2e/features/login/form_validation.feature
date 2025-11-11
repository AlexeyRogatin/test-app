Feature: Login Form Validation
  As a user
  I want real-time form validation
  So that I can fix errors before submitting

  Scenario: Email field validation
    Given I am on the login page
    When I enter email "invalid"
    Then I should see email format error
    When I clear the email field
    Then I should see email required error

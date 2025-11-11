Feature: User Login
  As a user
  I want to login to the system
  So that I can access my tests

  Scenario: Successful login with valid credentials
    Given I am on the login page
    When I enter email "test@example.com"
    And I enter password "password123" 
    And I click the login button
    Then I should be redirected to the dashboard
    And I should see my username "Test User"
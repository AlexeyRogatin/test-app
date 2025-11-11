Feature: Test Creation
  As a teacher
  I want to create tests
  So that students can take them

  Scenario: Create a simple test with one question
    Given I am logged in as "test@example.com"
    When I go to test creation page
    And I create test with title "Math Quiz"
    And I add a multiple choice question
    And I publish the test
    Then I should see test creation success
    And I should get a shareable link
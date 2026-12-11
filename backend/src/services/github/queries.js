export const CONTRIBUTIONS_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner isFork owner { login } }
        contributions(first: 100) { nodes { occurredAt commitCount } }
      }
      pullRequestContributions(first: 100) {
        nodes { pullRequest {
          id number title url createdAt mergedAt merged state
          author { login }
          repository { nameWithOwner owner { login } }
        } }
      }
      pullRequestReviewContributions(first: 100) {
        nodes { occurredAt pullRequestReview { id url author { login } pullRequest { number author { login } repository { nameWithOwner owner { login } } } } }
      }
      issueContributions(first: 100) {
        nodes { issue { id number title url createdAt closedAt state author { login } repository { nameWithOwner owner { login } } } }
      }
    }
  }
}`;

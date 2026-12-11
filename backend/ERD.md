# EventDesk Entity Relationship Diagram

```mermaid
erDiagram
    User {
        string id PK
        string name
        string email UK
        string passwordHash
        string role
        boolean isActive
        datetime createdAt
        datetime updatedAt
        datetime deletedAt
    }

    RefreshToken {
        string id PK
        string userId FK
        string tokenHash UK
        datetime expiresAt
        datetime revokedAt
        datetime createdAt
    }

    Event {
        string id PK
        string organizerId FK
        string title
        string description
        string venue
        datetime startsAt
        datetime endsAt
        int ticketPriceCents
        int totalTickets
        int availableTickets
        string category
        string_array tags
        string status
        datetime reminderSentAt
        datetime createdAt
        datetime updatedAt
        datetime deletedAt
    }

    Booking {
        string id PK
        string userId FK
        string eventId FK
        int quantity
        int totalPriceCents
        string status
        datetime createdAt
        datetime updatedAt
        datetime deletedAt
    }

    Review {
        string id PK
        string userId FK
        string eventId FK
        string parentId FK
        int rating
        string comment
        datetime createdAt
        datetime updatedAt
        datetime deletedAt
    }

    Notification {
        string id PK
        string userId FK
        string type
        string title
        string message
        boolean isRead
        datetime createdAt
    }

    AuditLog {
        string id PK
        string actorId FK
        string action
        string entityType
        string entityId
        json metadata
        datetime createdAt
    }

    User ||--o{ RefreshToken : "has"
    User ||--o{ Event : "organizes"
    User ||--o{ Booking : "makes"
    User ||--o{ Review : "writes"
    User ||--o{ Notification : "receives"
    User |o--o{ AuditLog : "performs"
    Event ||--o{ Booking : "has"
    Event ||--o{ Review : "receives"
    Review |o--o{ Review : "replies (1 level)"
```

## Notes
- **Soft deletes (`deletedAt`):** `User`, `Event`, `Booking`, and `Review` retain records on deletion by setting `deletedAt` instead of removing rows.
- **1-level review replies (`parentId`):** Top-level reviews have `parentId = null` and a `1–5` `rating`. Organizer/Admin replies reference `parentId` with `rating = null`, and nested replies are blocked in the service layer.
- **Atomic ticket tracking & reminders:** `Event.availableTickets` is updated atomically inside database transactions to prevent overselling, and `Event.reminderSentAt` prevents duplicate scheduled reminders.

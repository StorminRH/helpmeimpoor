# Testing Guide: MCP Tools Reference

> **Full documentation available at:** `/Users/rhorne33/Workspace/Shopper/Project Documents/Testing-Guide-MCP-Tools.md`

## Quick Reference for Phase 5+ Testing

### Essential MCP Commands Used:
```javascript
// Project discovery
list_projects({})

// Schema validation  
get_database_tables({projectId: "super-queen-05591929"})
describe_table_schema({projectId: "super-queen-05591929", tableName: "User"})

// Integration testing
run_sql({projectId: "super-queen-05591929", sql: "SELECT * FROM \"User\";"})
```

### Key Learning:
✅ **USE MCP for**: Database integration testing, live authentication validation, schema constraints
❌ **AVOID LOCAL for**: Complex TypeScript imports, Node.js environment issues, production database testing

### Phase 5 Success:
- Authentication backend fully tested with live Neon database
- All tests passed using MCP tools after local Node.js testing failed
- Real database constraints and security validated

See full documentation for complete MCP tool inventory and testing best practices.
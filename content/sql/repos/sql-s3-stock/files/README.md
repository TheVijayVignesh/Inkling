# Stock movement service

This database bundle tracks warehouse items and signed stock movements.

## Files
- migrations create the tables and baseline rows.
- functions record incoming and outgoing movement events.
- views expose current quantities and replenishment candidates.

The application writes movements through the database function and reads the view for its pick dashboard.

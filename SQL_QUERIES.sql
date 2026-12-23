-- SQL_QUERIES.sql
-- Northwind-like schema: Products, Categories, Suppliers
-- Discontinued: 0 = on sale, 1 = discontinued

-- 1. Names and prices of products that are on sale and cost more than 20,
--    from most expensive to cheapest.
SELECT
    p.ProductName,
    p.UnitPrice
FROM Products AS p
WHERE p.Discontinued = 0
  AND p.UnitPrice > 20
ORDER BY p.UnitPrice DESC;

-- 2. Product name and category name for all products in the Seafood category.
SELECT
    p.ProductName,
    c.CategoryName
FROM Products AS p
INNER JOIN Categories AS c
    ON c.CategoryID = p.CategoryID
WHERE c.CategoryName = 'Seafood';

-- 3. Product name, category name, supplier name and country for products that
--    need reordering (on sale and UnitsInStock <= ReorderLevel).
SELECT
    p.ProductName,
    c.CategoryName,
    s.CompanyName,
    s.Country
FROM Products AS p
INNER JOIN Categories AS c
    ON c.CategoryID = p.CategoryID
INNER JOIN Suppliers AS s
    ON s.SupplierID = p.SupplierID
WHERE p.Discontinued = 0
  AND p.UnitsInStock <= p.ReorderLevel
ORDER BY p.ProductName;

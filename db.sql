CREATE TABLE roles(id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL);
CREATE TABLE users(id SERIAL PRIMARY KEY, login TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role_id INT NOT NULL REFERENCES roles);
CREATE TABLE clients(id SERIAL PRIMARY KEY, full_name TEXT NOT NULL, phone TEXT NOT NULL);
CREATE TABLE device_types(id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL);
CREATE TABLE statuses(id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL);
CREATE TABLE orders(id SERIAL PRIMARY KEY, client_id INT NOT NULL REFERENCES clients, device_type_id INT NOT NULL REFERENCES device_types,
 status_id INT NOT NULL DEFAULT 1 REFERENCES statuses, problem TEXT NOT NULL, price NUMERIC(10,2) NOT NULL CHECK(price>=0), created_at TIMESTAMP DEFAULT now());
CREATE TABLE order_history(id SERIAL PRIMARY KEY, order_id INT NOT NULL REFERENCES orders ON DELETE CASCADE,
 status_id INT NOT NULL REFERENCES statuses, user_id INT REFERENCES users ON DELETE SET NULL, changed_at TIMESTAMP DEFAULT now());
INSERT INTO roles(name) VALUES ('admin'),('manager');
INSERT INTO statuses(name) VALUES ('Принята'),('В работе'),('Готова'),('Выдана');
INSERT INTO device_types(name) VALUES ('Смартфон'),('Ноутбук'),('Планшет');

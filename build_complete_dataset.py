import json

# Define the exact structured products
ordered_items = [
    # Crepe Mega - Classicos
    ('Crepe Mega', 'Classicos', 'Crepe Frango com Catupiry', 34.0, 42.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 100, 4.02),
        ('Catupiry Original', 'g', 100, 3.15),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Classicos', 'Crepe Peito de Peru com Minas', 34.0, 42.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Peito de Peru', 'g', 100, 4.15),
        ('Queijo Minas', 'g', 100, 2.89),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Classicos', 'Crepe Mega Queijo com Presunto, Tomate e Orégano', 32.0, 40.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Presunto', 'g', 100, 1.99),
        ('Muçarela', 'g', 100, 3.59),
        ('Tomate Fresco', 'g', 30, 0.21),
        ('Orégano', 'g', 2, 0.05),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Classicos', 'Crepe Mega Calabresa, Muçarela e Cebola', 32.0, 40.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Calabresa Especial', 'g', 100, 3.00),
        ('Muçarela', 'g', 100, 3.59),
        ('Cebola', 'g', 30, 0.14),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Na vibe do Presunto
    ('Crepe Mega', 'Na vibe do Presunto', 'Crepe Classico', 30.0, 38.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Presunto', 'g', 100, 1.99),
        ('Muçarela', 'g', 100, 3.59),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Presunto', 'Crepe Mega Sagaz', 35.0, 44.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Presunto', 'g', 100, 1.99),
        ('Creme de Queijos', 'g', 120, 4.20),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Presunto', 'Crepe Mega Provoleta', 35.0, 44.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Presunto', 'g', 80, 1.59),
        ('Provolone Defumado', 'g', 100, 4.58),
        ('Tomate Seco', 'g', 30, 1.20),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Na vibe do Queijo
    ('Crepe Mega', 'Na vibe do Queijo', 'Crepe Atrevido', 34.0, 42.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Muçarela', 'g', 90, 3.23),
        ('Bacon Crocante', 'g', 40, 2.42),
        ('Tomate Fresco', 'g', 60, 0.42),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Queijo', 'Crepe Jamaica', 34.0, 42.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Muçarela', 'g', 80, 2.87),
        ('Palmito', 'g', 50, 1.80),
        ('Tomate Fresco', 'g', 40, 0.28),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Queijo', 'Crepe Tranquilo', 32.0, 40.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Queijo Minas', 'g', 100, 2.89),
        ('Tomate Fresco', 'g', 30, 0.21),
        ('Alho Poró', 'g', 20, 0.35),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Queijo', 'Crepe Murruga', 35.0, 43.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Catupiry Original', 'g', 100, 3.15),
        ('Muçarela', 'g', 120, 4.31),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Os Gratinados
    ('Crepe Mega', 'Os Gratinados', 'Crepe Lasagna de Carne', 38.0, 48.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Carne Moída Refogada', 'g', 120, 4.50),
        ('Molho Tomate Artesanal', 'g', 80, 0.81),
        ('Muçarela', 'g', 80, 2.87),
        ('Presunto', 'g', 50, 1.00),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Os Gratinados', 'Crepe Parmegiana Frango', 38.0, 48.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 120, 4.82),
        ('Molho Tomate Artesanal', 'g', 80, 0.81),
        ('Muçarela', 'g', 80, 2.87),
        ('Parmesão Ralado', 'g', 20, 0.94),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Na vibe do Ovo
    ('Crepe Mega', 'Na vibe do Ovo', 'Crepe Ovo Mexido Fininho', 29.0, 36.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('OVO MEXIDO', 'g', 120, 2.06),
        ('Muçarela', 'g', 60, 2.15),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Ovo', 'Crepe Ovo Mexido Bacon Sarado', 33.0, 41.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('OVO MEXIDO', 'g', 120, 2.06),
        ('Bacon Crocante', 'g', 40, 2.42),
        ('Muçarela', 'g', 60, 2.15),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Na vibe do Frango
    ('Crepe Mega', 'Na vibe do Frango', 'Crepe Borogodó', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 105, 4.22),
        ('Creme de Queijos', 'g', 115, 4.02),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Frango', 'Crepe Chapado', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 105, 4.22),
        ('Molho Branco', 'g', 60, 1.26),
        ('Provolone Defumado', 'g', 100, 4.58),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Frango', 'Crepe Frangozola', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 120, 4.82),
        ('Molho Branco', 'g', 100, 2.10),
        ('Gorgonzola Nobre', 'g', 30, 2.20),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Frango', 'Crepe Mega Jammin', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 100, 4.02),
        ('Milho Verde', 'g', 40, 0.79),
        ('Catupiry Original', 'g', 80, 2.52),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Frango', 'Crepe Mega Fala Serio', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 100, 4.02),
        ('Bacon Crocante', 'g', 30, 1.81),
        ('Catupiry Original', 'g', 70, 2.21),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe do Frango', 'Crepe Mega Surreal', 37.0, 46.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE FRANGO', 'g', 100, 4.02),
        ('Cheddar Cremoso', 'g', 80, 2.80),
        ('Bacon Crocante', 'g', 30, 1.81),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Os Picantes
    ('Crepe Mega', 'Os Picantes', 'Crepe Chilli Mexicano', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('CHILLI MEXICANO', 'g', 120, 4.50),
        ('Cheddar Cremoso', 'g', 70, 2.45),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Os Picantes', 'Crepe Marrento', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Calabresa Especial', 'g', 100, 3.00),
        ('Pimenta Jalapeño / Chilli', 'g', 30, 1.20),
        ('Muçarela', 'g', 80, 2.87),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Na vibe da Calabresa
    ('Crepe Mega', 'Na vibe da Calabresa', 'Crepe Tipo Assim', 33.0, 41.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Calabresa Especial', 'g', 100, 3.00),
        ('Catupiry Original', 'g', 80, 2.52),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe da Calabresa', 'Crepe Mega Show de Bola', 35.0, 43.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Calabresa Especial', 'g', 90, 2.70),
        ('Provolone Defumado', 'g', 80, 3.66),
        ('Cebola Caramelizada', 'g', 30, 0.93),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na vibe da Calabresa', 'Crepe Mega Jahé', 35.0, 43.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Calabresa Especial', 'g', 90, 2.70),
        ('Creme de Queijos', 'g', 90, 3.15),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Os Do Mar
    ('Crepe Mega', 'Os Do Mar', 'Crepe Camarão Catupiry', 44.0, 55.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('RECHEIO DE CAMARÃO', 'g', 140, 9.63),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Os Do Mar', 'Crepe Marola', 40.0, 50.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Atum Nobre', 'g', 100, 4.80),
        ('Muçarela', 'g', 80, 2.87),
        ('Cebola', 'g', 30, 0.14),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Os Intensos
    ('Crepe Mega', 'Os Intensos', 'Crepe Nordestino', 39.0, 49.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Carne Seca Desfiada', 'g', 100, 7.80),
        ('Queijo Coalho / Minas', 'g', 80, 2.31),
        ('Manteiga de Garrafa', 'g', 10, 0.50),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Os Intensos', 'Crepe Sinistro', 39.0, 49.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Carne Seca Desfiada', 'g', 100, 7.80),
        ('Catupiry Original', 'g', 80, 2.52),
        ('Cebola Caramelizada', 'g', 30, 0.93),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Os Intensos', 'Crepe Mega Boi Chic', 39.0, 49.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Carne Desfiada com Molho', 'g', 110, 6.20),
        ('Provolone Defumado', 'g', 70, 3.21),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),

    # Crepe Mega - Na Vibe do Peru
    ('Crepe Mega', 'Na Vibe do Peru', 'Crepe Mega Marombeiro', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Peito de Peru', 'g', 90, 3.74),
        ('OVO MEXIDO', 'g', 100, 1.72),
        ('Queijo Minas', 'g', 60, 1.73),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na Vibe do Peru', 'Crepe Mega Surfista', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Peito de Peru', 'g', 90, 3.74),
        ('Muçarela', 'g', 80, 2.87),
        ('Alho Poró', 'g', 20, 0.35),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
    ('Crepe Mega', 'Na Vibe do Peru', 'Crepe Mega Bacana', 36.0, 45.0, [
        ('massa Mega', 'g', 90, 0.49),
        ('Peito de Peru', 'g', 90, 3.74),
        ('Catupiry Original', 'g', 80, 2.52),
        ('Margarina com Salsa', 'g', 10, 0.10)
    ]),
]

print(f"Sample builder contains {len(ordered_items)} Crepe Mega products.")

import json

# Read subrecipes and base items
with open('src/data/generated_subrecipes.json') as f:
    subs = json.load(f)

# Ingredients list where user specifies cost per kg or unit
ingredients = []

# Add sub-recipes as ready-to-use ingredients
for s in subs:
    unit_str = 'kg' if s['unit'] == 'g' else ('l' if s['unit'] == 'ml' else s['unit'])
    cost_per_kg = s['costPerUnit'] * 1000 if s['unit'] == 'g' else (s['costPerUnit'] * 1000 if s['unit'] == 'ml' else s['costPerUnit'])
    ingredients.append({
        'id': f"ing_{s['id']}",
        'name': s['name'],
        'category': s['category'],
        'unit': unit_str,
        'costPerKg': round(cost_per_kg, 2),
        'cost': s['costPerUnit'], # cost per g/ml/un
        'isSubRecipe': True,
        'subRecipeId': s['id']
    })

# Add raw ingredients from user
raw_items = [
    ('Frango Inteiro / Peito', 'Carnes & Proteínas', 'kg', 27.99),
    ('Carne Moída de Primeira', 'Carnes & Proteínas', 'kg', 53.90),
    ('Carne Seca Desfiada', 'Carnes & Proteínas', 'kg', 78.00),
    ('Camarão Limpo', 'Carnes & Proteínas', 'kg', 85.80),
    ('Presunto Cozido', 'Frios & Queijos', 'kg', 19.90),
    ('Peito de Peru Defumado', 'Frios & Queijos', 'kg', 41.50),
    ('Muçarela Especial', 'Frios & Queijos', 'kg', 35.90),
    ('Queijo Minas Frescal', 'Frios & Queijos', 'kg', 28.90),
    ('Queijo Provolone Defumado', 'Frios & Queijos', 'kg', 45.80),
    ('Queijo Gorgonzola Nobre', 'Frios & Queijos', 'kg', 73.30),
    ('Queijo Parmesão Ralado', 'Frios & Queijos', 'kg', 46.90),
    ('Catupiry Original', 'Frios & Queijos', 'kg', 31.50),
    ('Cheddar Cremoso', 'Frios & Queijos', 'kg', 35.00),
    ('Bacon Especial', 'Carnes & Proteínas', 'kg', 60.42),
    ('Calabresa Especial', 'Carnes & Proteínas', 'kg', 29.97),
    ('Ovos Médios', 'Hortifruti & Ovos', 'un', 0.60),
    ('Tomate Fresco', 'Hortifruti & Ovos', 'kg', 7.00),
    ('Cebola', 'Hortifruti & Ovos', 'kg', 4.50),
    ('Alho Descascado', 'Hortifruti & Ovos', 'kg', 26.00),
    ('Alho Poró', 'Hortifruti & Ovos', 'kg', 17.50),
    ('Palmito em Conserva', 'Conservas', 'kg', 36.00),
    ('Milho Verde Conserva', 'Conservas', 'kg', 19.80),
    ('Azeitona Fatiada', 'Conservas', 'kg', 25.00),
    ('Chocolate em Barra', 'Doces & Coberturas', 'kg', 12.20),
    ('Nutella Original', 'Doces & Coberturas', 'kg', 49.90),
    ('Doce de Leite Viçosa', 'Doces & Coberturas', 'kg', 24.50),
    ('Creme de Leite', 'Laticínios', 'kg', 7.83),
    ('Leite Condensado', 'Laticínios', 'kg', 12.50),
    ('Farinha de Trigo Especial', 'Secos & Farinhas', 'kg', 3.49),
    ('Mistura Ovo e Leite em Pó', 'Secos & Farinhas', 'kg', 55.00),
    ('Goma de Tapioca Pura', 'Secos & Farinhas', 'kg', 9.98),
    ('Margarina Culinária 80% lipídios', 'Gorduras & Óleos', 'kg', 9.70),
    ('Azeite Extra Virgem', 'Gorduras & Óleos', 'l', 35.00),
    ('Açúcar Refinado', 'Secos & Farinhas', 'kg', 3.60),
    ('Sal Refinado', 'Secos & Farinhas', 'kg', 1.80),
    ('Banana Prata', 'Hortifruti & Ovos', 'kg', 6.00),
    ('Morango Fresco', 'Hortifruti & Ovos', 'kg', 22.00),

    # Embalagens Delivery e Salão
    ('Saco Viagem Kraft', 'Embalagens Delivery', 'un', 0.47),
    ('Guardanapo Papel', 'Embalagens Delivery', 'un', 0.07),
    ('Caixinha Viagem Crepe', 'Embalagens Delivery', 'un', 1.10),
    ('Embalagem Meia Salada', 'Embalagens Delivery', 'un', 1.12),
    ('Embalagem Salada Inteira', 'Embalagens Delivery', 'un', 1.85),
    ('Lacre Viagem Segurança', 'Embalagens Delivery', 'un', 0.05),
    ('Pote Manteiga / Molho', 'Embalagens Delivery', 'un', 0.41),
    ('Garrafinha Suco 500 ml', 'Embalagens Delivery', 'un', 0.87),
    ('Garrafinha Suco 300 ml', 'Embalagens Delivery', 'un', 1.26),
    ('Copinho 50ml', 'Embalagens Delivery', 'un', 0.22),
    ('Garfo/Faca Descartável', 'Embalagens Delivery', 'un', 0.64),
    ('Lâmina de Bandeja Salão', 'Embalagens Salão', 'un', 0.07),
    ('Saco de Talher Salão', 'Embalagens Salão', 'un', 0.08),
]

for idx, (name, cat, unit, cost_kg) in enumerate(raw_items, start=1):
    cost_per_unit = cost_kg / 1000 if unit == 'kg' or unit == 'l' else cost_kg
    ingredients.append({
        'id': f"ing_raw_{idx}",
        'name': name,
        'category': cat,
        'unit': unit,
        'costPerKg': cost_kg,
        'cost': round(cost_per_unit, 4),
        'isSubRecipe': False
    })

with open('src/data/generated_ingredients.json', 'w') as out:
    json.dump(ingredients, out, indent=2, ensure_ascii=False)

print(f"Generated {len(ingredients)} ingredients in generated_ingredients.json")

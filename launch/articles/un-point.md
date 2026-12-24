---
title: Un point dans une liste d'autorisation laisse entrer un autre site
published: false
description: La regex a l'air juste et ses tests passent. Essayez un domaine qui lui ressemble.
tags: french, regex, security, webdev
cover_image: https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/launch/github-social-preview.png
---

Voici un contrôle qui décide qui reçoit un jeton de connexion.

```python
import re

ALLOWED = r"^https://app.example\.com$"

def send_token(origin):
    print(f"login token sent to {origin}")
    return True

def answer(origin):
    if re.match(ALLOWED, origin):
        return send_token(origin)
    return False
```

Il y a un début, une fin, et quelqu'un a même pensé à échapper un point. Deux tests l'accompagnent et ils passent : `https://app.example.com` reçoit le jeton, `https://evil.example` ne le reçoit pas.

Essayez maintenant `https://app-example.com`.

```text
login token sent to https://app.example.com
login token sent to https://app-example.com
```

La deuxième adresse est un autre domaine. N'importe qui peut réserver un nom de ce genre.

## Où est le trou

Le motif contient deux points, et seul le deuxième a une barre oblique inverse. Dans une regex, un point seul veut dire « n'importe quel caractère sauf un saut de ligne ». Le premier accepte donc un vrai point, un tiret, un `x`, ce que vous voulez.

J'ai fabriqué cet exemple pour l'article, mais l'erreur est ancienne. On lit `app.example` comme un nom de domaine, parce que ça y ressemble, et on ne voit plus l'opérateur. Les tests n'aident pas : celui qui les écrit pense à un site complètement différent, et ce site échoue simplement parce que ses lettres sont différentes.

Le test qui trouve l'erreur ne change qu'un caractère :

```python
def test_un_sosie_est_refuse(self):
    self.assertFalse(answer("https://app-example.com"))
```

Et la correction tient en une barre oblique inverse :

```python
ALLOWED = r"^https://app\.example\.com$"
```

Un détail de plus en Python : `$` accepte aussi un saut de ligne final, donc `"https://app.example.com\n"` passe encore. Utilisez `re.fullmatch`, ou terminez le motif par `\Z`.

Mieux encore, pour une liste fixe, laissez tomber la regex :

```python
ALLOWED = {"https://app.example.com"}

def allowed(origin):
    return origin in ALLOWED
```

Un ensemble ne contient pas d'opérateurs.

## Retrouver celles que vous avez déjà

L'indice, c'est une ligne où un point est échappé et l'autre non :

```sh
grep -rnE '[a-z0-9]\.[a-z0-9-]+\\\.[a-z]' --include='*.py' --include='*.js' .
```

Il y aura du bruit. Lisez chaque résultat et demandez-vous ce que le point a le droit d'être.

Je développe un outil gratuit qui fait cette lecture : [Regex For Humans](https://othmaneblial.github.io/Regex-For-Humans/). Vous collez le motif et il le dit avec des mots. L'atelier existe en français. Pour celui-ci, il répond que le point accepte n'importe quel caractère et montre `https://app-example.com` parmi les textes qui passent. C'est un analyseur avec des règles fixes, sans IA, et le motif reste dans votre navigateur. Le code est [sur GitHub](https://github.com/OthmaneBlial/Regex-For-Humans).

*J'ai utilisé une IA pour m'aider à rédiger cet article. Le code et sa sortie viennent d'une vraie exécution avec Python 3.15.*

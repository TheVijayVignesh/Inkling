Report for {{ owner | title }}
Team of {{ team | length }}:
{% for owner in team %}  * {{ owner | title }}{% if owner == "ada" %} (author){% endif %}
{% endfor %}Signed: {{ owner | title }}
Tags: {% if tags %}{{ tags | sort | join }}{% else %}none{% endif %}

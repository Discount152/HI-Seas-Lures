from .categories import CATEGORIES

def categories(request):
    return {"nav_categories": CATEGORIES}

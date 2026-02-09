import logging

from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Profile

User = get_user_model()
logger = logging.getLogger(__name__)


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """Create Profile when a new User is created."""
    if created:
        try:
            Profile.objects.get_or_create(user=instance)
        except Exception:
            logger.exception("Failed to create Profile for user %s", instance.pk)

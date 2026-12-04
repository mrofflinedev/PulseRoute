from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0001_initial'),
    ]

    operations = [
        migrations.AlterField(
            model_name='user',
            name='role',
            field=models.CharField(
                choices=[
                    ('HOSPITAL_ADMIN', 'Hospital Admin'),
                    ('DISPATCHER', 'Dispatcher'),
                    ('PARAMEDIC', 'Paramedic'),
                ],
                default='DISPATCHER',
                max_length=20,
            ),
        ),
    ]

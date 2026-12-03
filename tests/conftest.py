import os

# Tests run on the labelled demo data. A developer's real Access Secret in .env must not switch them to the live API
# (load_dotenv leaves a variable that is already set).
os.environ["ZHIHU_ACCESS_SECRET"] = ""

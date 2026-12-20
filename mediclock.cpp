#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_MEDS     20
#define NAME_LEN     30
#define DOSE_LEN     20
#define LOW_STOCK    3
#define DATA_FILE    "medicines.dat"
#define HTML_FILE    "schedule.html"

/* ---------- Structure ---------- */
struct Medicine {
    char name[NAME_LEN];
    char dosage[DOSE_LEN];
    int  morning;      /* 1 = take in the morning   */
    int  afternoon;    /* 1 = take in the afternoon */
    int  night;        /* 1 = take at night         */
    int  beforeFood;   /* 1 = before food, 0 = after food */
    int  stock;        /* tablets remaining */
};

struct Medicine meds[MAX_MEDS];
int count = 0;

/* ---------- Input helpers (fgets based) ---------- */
void readLine(const char *prompt, char *buf, int size) {
    printf("%s", prompt);
    if (fgets(buf, size, stdin) != NULL) {
        buf[strcspn(buf, "\n")] = '\0';   /* remove the newline */
    } else {
        buf[0] = '\0';
    }
}

int readInt(const char *prompt, int min, int max) {
    char line[50];
    int value;
    while (1) {
        printf("%s", prompt);
        if (fgets(line, sizeof(line), stdin) != NULL &&
            sscanf(line, "%d", &value) == 1 &&
            value >= min && value <= max) {
            return value;
        }
        printf("  Please enter a number between %d and %d.\n", min, max);
    }
}

/* ---------- Save / Load data (file handling) ---------- */
void saveData(void) {
    FILE *fp = fopen(DATA_FILE, "w");
    int i;
    if (fp == NULL) {
        printf("  Could not save data.\n");
        return;
    }
    fprintf(fp, "%d\n", count);
    for (i = 0; i < count; i++) {
        fprintf(fp, "%s\n%s\n%d %d %d %d %d\n",
                meds[i].name, meds[i].dosage,
                meds[i].morning, meds[i].afternoon, meds[i].night,
                meds[i].beforeFood, meds[i].stock);
    }
    fclose(fp);
}

void loadData(void) {
    FILE *fp = fopen(DATA_FILE, "r");
    char line[100];
    int i, n = 0;
    if (fp == NULL) return;               /* no saved data yet */

    if (fgets(line, sizeof(line), fp) == NULL || sscanf(line, "%d", &n) != 1) {
        fclose(fp);
        return;
    }
    for (i = 0; i < n && i < MAX_MEDS; i++) {
        if (fgets(meds[i].name, NAME_LEN, fp) == NULL) break;
        meds[i].name[strcspn(meds[i].name, "\n")] = '\0';
        if (fgets(meds[i].dosage, DOSE_LEN, fp) == NULL) break;
        meds[i].dosage[strcspn(meds[i].dosage, "\n")] = '\0';
        if (fgets(line, sizeof(line), fp) == NULL) break;
        sscanf(line, "%d %d %d %d %d",
               &meds[i].morning, &meds[i].afternoon, &meds[i].night,
               &meds[i].beforeFood, &meds[i].stock);
        count++;
    }
    fclose(fp);
}

/* ---------- Module 1: add medicines ---------- */
void addMedicines(void) {
    int how_many, i, j, duplicate;
    char temp[NAME_LEN];

    if (count >= MAX_MEDS) {
        printf("  List is full (max %d medicines).\n", MAX_MEDS);
        return;
    }
    how_many = readInt("How many medicines to add? ", 1, MAX_MEDS - count);

    for (i = 0; i < how_many; i++) {
        printf("\n--- Medicine %d ---\n", count + 1);

        /* name, with duplicate check using strcmp */
        do {
            duplicate = 0;
            readLine("Medicine name       : ", temp, NAME_LEN);
            if (strlen(temp) == 0) {
                printf("  Name cannot be empty.\n");
                duplicate = 1;
                continue;
            }
            for (j = 0; j < count; j++) {
                if (strcmp(meds[j].name, temp) == 0) {
                    printf("  '%s' is already in the list.\n", temp);
                    duplicate = 1;
                    break;
                }
            }
        } while (duplicate);
        strcpy(meds[count].name, temp);

        readLine("Dosage (e.g. 1 tablet): ", meds[count].dosage, DOSE_LEN);
        meds[count].morning   = readInt("Morning?   (1 = Yes, 0 = No): ", 0, 1);
        meds[count].afternoon = readInt("Afternoon? (1 = Yes, 0 = No): ", 0, 1);
        meds[count].night     = readInt("Night?     (1 = Yes, 0 = No): ", 0, 1);

        if (!meds[count].morning && !meds[count].afternoon && !meds[count].night) {
            printf("  Not scheduled in any slot - defaulting to Morning.\n");
            meds[count].morning = 1;
        }
        meds[count].beforeFood = readInt("Food (1 = Before, 0 = After): ", 0, 1);
        meds[count].stock      = readInt("Tablets in stock          : ", 0, 999);
        count++;
    }
    saveData();
    printf("\n  Saved. Total medicines: %d\n", count);
}

/* ---------- View all medicines ---------- */
void viewMedicines(void) {
    int i;
    if (count == 0) {
        printf("  No medicines added yet.\n");
        return;
    }
    printf("\n%-3s %-20s %-14s %-4s %-4s %-4s %-7s %s\n",
           "No", "Name", "Dosage", "M", "A", "N", "Food", "Stock");
    printf("-----------------------------------------------------------------------\n");
    for (i = 0; i < count; i++) {
        printf("%-3d %-20s %-14s %-4s %-4s %-4s %-7s %d\n",
               i + 1, meds[i].name, meds[i].dosage,
               meds[i].morning   ? "Yes" : "-",
               meds[i].afternoon ? "Yes" : "-",
               meds[i].night     ? "Yes" : "-",
               meds[i].beforeFood ? "Before" : "After",
               meds[i].stock);
    }
}

/* ---------- Module 2: low-stock check ---------- */
int checkLowStock(int showMessages) {
    int i, low = 0;
    for (i = 0; i < count; i++) {
        if (meds[i].stock <= LOW_STOCK) {
            low++;
            if (showMessages) {
                printf("  [!] LOW STOCK: %s - only %d left. Please refill.\n",
                       meds[i].name, meds[i].stock);
            }
        }
    }
    if (showMessages && low == 0) {
        printf("  All medicines have enough stock.\n");
    }
    return low;
}

/* ---------- Helper: print one slot column in the HTML ---------- */
void writeColumn(FILE *fp, const char *title, const char *cssClass, int slot) {
    int i, found = 0, inSlot;

    fprintf(fp, "    <div class=\"column %s\">\n", cssClass);
    fprintf(fp, "      <h2>%s</h2>\n", title);

    for (i = 0; i < count; i++) {
        inSlot = (slot == 0) ? meds[i].morning :
                 (slot == 1) ? meds[i].afternoon : meds[i].night;
        if (!inSlot) continue;

        found = 1;
        fprintf(fp, "      <div class=\"card\">\n");
        fprintf(fp, "        <div class=\"name\">%s</div>\n", meds[i].name);
        fprintf(fp, "        <div class=\"dose\">Dose: %s</div>\n", meds[i].dosage);

        if (meds[i].beforeFood)
            fprintf(fp, "        <span class=\"badge before\">Before Food</span>\n");
        else
            fprintf(fp, "        <span class=\"badge after\">After Food</span>\n");

        if (meds[i].stock <= LOW_STOCK)
            fprintf(fp, "        <span class=\"badge low\">Low Stock: %d left</span>\n",
                    meds[i].stock);

        fprintf(fp, "      </div>\n");
    }
    if (!found) {
        fprintf(fp, "      <p class=\"none\">No medicines</p>\n");
    }
    fprintf(fp, "    </div>\n");
}

/* ---------- Module 3: generate the website ---------- */
void generateWebsite(void) {
    FILE *fp;
    int low;

    if (count == 0) {
        printf("  Add some medicines first.\n");
        return;
    }
    fp = fopen(HTML_FILE, "w");
    if (fp == NULL) {
        printf("  Could not create %s\n", HTML_FILE);
        return;
    }

    fprintf(fp, "<!DOCTYPE html>\n<html>\n<head>\n<meta charset=\"UTF-8\">\n");
    fprintf(fp, "<title>MediClock Schedule</title>\n<style>\n");
    fprintf(fp, "  body { font-family: Arial, sans-serif; background: #f4f6f8; margin: 20px; }\n");
    fprintf(fp, "  h1 { text-align: center; color: #16243e; margin-bottom: 4px; }\n");
    fprintf(fp, "  .sub { text-align: center; color: #555; margin-bottom: 20px; }\n");
    fprintf(fp, "  .alert { background: #fdecea; color: #b71c1c; border: 2px solid #e53935;\n");
    fprintf(fp, "           padding: 10px; border-radius: 8px; margin-bottom: 20px;\n");
    fprintf(fp, "           text-align: center; font-weight: bold; }\n");
    fprintf(fp, "  .grid { display: flex; gap: 15px; }\n");
    fprintf(fp, "  .column { flex: 1; border-radius: 10px; padding: 12px; }\n");
    fprintf(fp, "  .column h2 { text-align: center; margin-top: 0; }\n");
    fprintf(fp, "  .morning   { background: #fff4d6; border: 2px solid #f5a623; }\n");
    fprintf(fp, "  .afternoon { background: #dff1fc; border: 2px solid #2d8fd5; }\n");
    fprintf(fp, "  .night     { background: #e6e8fa; border: 2px solid #5b63a8; }\n");
    fprintf(fp, "  .card { background: white; border-radius: 8px; padding: 10px;\n");
    fprintf(fp, "          margin-bottom: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.2); }\n");
    fprintf(fp, "  .name { font-size: 18px; font-weight: bold; }\n");
    fprintf(fp, "  .dose { color: #444; margin: 4px 0 8px; }\n");
    fprintf(fp, "  .badge { display: inline-block; padding: 3px 9px; border-radius: 12px;\n");
    fprintf(fp, "           color: white; font-size: 13px; margin-right: 5px; }\n");
    fprintf(fp, "  .before { background: #2f855a; }\n");
    fprintf(fp, "  .after  { background: #4a5568; }\n");
    fprintf(fp, "  .low    { background: #d32f2f; }\n");
    fprintf(fp, "  .none   { text-align: center; color: #888; }\n");
    fprintf(fp, "  @media print { body { background: white; } }\n");
    fprintf(fp, "</style>\n</head>\n<body>\n");

    fprintf(fp, "  <h1>MediClock - Daily Medicine Schedule</h1>\n");
    fprintf(fp, "  <div class=\"sub\">Take medicines at the right time, with or without food as shown</div>\n");

    low = checkLowStock(0);
    if (low > 0) {
        fprintf(fp, "  <div class=\"alert\">Refill needed for %d medicine(s) - stock is %d or less!</div>\n",
                low, LOW_STOCK);
    }

    fprintf(fp, "  <div class=\"grid\">\n");
    writeColumn(fp, "Morning",   "morning",   0);
    writeColumn(fp, "Afternoon", "afternoon", 1);
    writeColumn(fp, "Night",     "night",     2);
    fprintf(fp, "  </div>\n</body>\n</html>\n");
    fclose(fp);

    printf("  %s created successfully. Opening in browser...\n", HTML_FILE);

    /* auto-launch in the default web browser */
#ifdef _WIN32
    system("start schedule.html");
#elif __APPLE__
    system("open schedule.html");
#else
    system("xdg-open schedule.html");
#endif
}

/* ---------- Main menu ---------- */
int main(void) {
    int choice;

    loadData();
    printf("=====================================\n");
    printf("   MediClock - Medicine Scheduler\n");
    printf("=====================================\n");
    if (count > 0) printf("Loaded %d saved medicine(s).\n", count);

    do {
        printf("\n1. Add medicines\n");
        printf("2. View medicines\n");
        printf("3. Check low stock\n");
        printf("4. Generate schedule (schedule.html)\n");
        printf("5. Exit\n");
        choice = readInt("Enter your choice: ", 1, 5);

        switch (choice) {
            case 1: addMedicines();       break;
            case 2: viewMedicines();      break;
            case 3: checkLowStock(1);     break;
            case 4: generateWebsite();    break;
            case 5: printf("Stay healthy. Goodbye!\n"); break;
        }
    } while (choice != 5);

    return 0;
}
